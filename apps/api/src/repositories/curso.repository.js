import { pool, query } from "../config/db.js";

const COLUMNAS_INSCRIPCION = `id, usuario_id, capacitacion_id, estado, progreso,
    to_char(fecha_limite, 'YYYY-MM-DD') AS fecha_limite,
    asignada_en, completada_en, actualizado_en`;

function estadoSegunProgreso(progreso) {
    if (progreso === 0) return "pendiente";
    if (progreso === 100) return "completada";
    return "en_curso";
}

// ---------------------------------------------------------------------------
// Lectura del curso (docente)
// ---------------------------------------------------------------------------

// La inscripción solo se devuelve si pertenece al docente
export async function buscarInscripcion(id, usuarioId) {
    const resultado = await query(
        `SELECT i.id, i.capacitacion_id, i.estado, i.progreso,
                to_char(i.fecha_limite, 'YYYY-MM-DD') AS fecha_limite,
                c.titulo, c.descripcion, c.duracion_horas, c.imagen_url,
                EXISTS (SELECT 1 FROM constancias k WHERE k.inscripcion_id = i.id) AS tiene_constancia
        FROM inscripciones i
        JOIN capacitaciones c ON c.id = i.capacitacion_id
        WHERE i.id = $1 AND i.usuario_id = $2`,
        [id, usuarioId],
    );
    return resultado.rows[0] ?? null;
}

// Contenido y avance de una inscripción. Nunca incluye cuál opción es la correcta.
export async function cargarCurso(capacitacionId, inscripcionId) {
    const [modulos, lecciones, preguntas, opciones, leidas, intentos] = await Promise.all([
        query(
            `SELECT id, orden, titulo FROM modulos
            WHERE capacitacion_id = $1 ORDER BY orden, id`,
            [capacitacionId],
        ),
        query(
            `SELECT l.id, l.modulo_id, l.orden, l.titulo, l.contenido
            FROM lecciones l JOIN modulos m ON m.id = l.modulo_id
            WHERE m.capacitacion_id = $1 ORDER BY l.orden, l.id`,
            [capacitacionId],
        ),
        query(
            `SELECT p.id, p.modulo_id, p.orden, p.enunciado
            FROM preguntas p JOIN modulos m ON m.id = p.modulo_id
            WHERE m.capacitacion_id = $1 ORDER BY p.orden, p.id`,
            [capacitacionId],
        ),
        query(
            `SELECT o.id, o.pregunta_id, o.orden, o.texto
            FROM opciones o
            JOIN preguntas p ON p.id = o.pregunta_id
            JOIN modulos m ON m.id = p.modulo_id
            WHERE m.capacitacion_id = $1 ORDER BY o.orden, o.id`,
            [capacitacionId],
        ),
        query(`SELECT leccion_id FROM progreso_leccion WHERE inscripcion_id = $1`, [inscripcionId]),
        query(
            `SELECT modulo_id,
                    COUNT(*)::int AS intentos,
                    MAX(nota)::int AS mejor_nota,
                    BOOL_OR(aprobado) AS aprobado,
                    (ARRAY_AGG(nota ORDER BY creado_en DESC, id DESC))[1] AS ultima_nota
            FROM intentos_cuestionario
            WHERE inscripcion_id = $1
            GROUP BY modulo_id`,
            [inscripcionId],
        ),
    ]);

    return {
        modulos: modulos.rows,
        lecciones: lecciones.rows,
        preguntas: preguntas.rows,
        opciones: opciones.rows,
        leidas: leidas.rows.map((fila) => fila.leccion_id),
        intentos: intentos.rows,
    };
}

// ---------------------------------------------------------------------------
// Cálculo del progreso (usado por el docente y por el administrador)
// ---------------------------------------------------------------------------

// Recalcula el progreso de UNA inscripción a partir del contenido actual del curso:
//   unidades = lecciones + módulos con cuestionario
//   hechas   = lecciones leídas + cuestionarios aprobados
// Si llega a 100 % marca la inscripción como completada y emite la constancia, todo con el
// mismo cliente (dentro de la transacción de quien llama). Devuelve la inscripción actualizada.
// Una capacitación sin contenido no se toca (no hay nada con qué calcular).
export async function recalcularProgreso(cliente, inscripcionId, generarCodigo) {
    const resultado = await cliente.query(
        `SELECT i.estado, i.progreso,
                (SELECT COUNT(*)::int
                    FROM lecciones l JOIN modulos m ON m.id = l.modulo_id
                    WHERE m.capacitacion_id = i.capacitacion_id) AS lecciones_total,
                (SELECT COUNT(*)::int
                    FROM progreso_leccion pl
                    JOIN lecciones l ON l.id = pl.leccion_id
                    JOIN modulos m ON m.id = l.modulo_id
                    WHERE pl.inscripcion_id = i.id AND m.capacitacion_id = i.capacitacion_id) AS lecciones_leidas,
                (SELECT COUNT(*)::int
                    FROM modulos m
                    WHERE m.capacitacion_id = i.capacitacion_id
                    AND EXISTS (SELECT 1 FROM preguntas p WHERE p.modulo_id = m.id)) AS cuestionarios_total,
                (SELECT COUNT(*)::int
                    FROM modulos m
                    WHERE m.capacitacion_id = i.capacitacion_id
                    AND EXISTS (SELECT 1 FROM preguntas p WHERE p.modulo_id = m.id)
                    AND EXISTS (SELECT 1 FROM intentos_cuestionario t
                                WHERE t.inscripcion_id = i.id AND t.modulo_id = m.id AND t.aprobado)
                ) AS cuestionarios_aprobados
        FROM inscripciones i
        WHERE i.id = $1`,
        [inscripcionId],
    );
    const fila = resultado.rows[0];

    const unidades = fila.lecciones_total + fila.cuestionarios_total;
    if (unidades === 0) return leerInscripcion(cliente, inscripcionId);

    const hechas = fila.lecciones_leidas + fila.cuestionarios_aprobados;
    // Solo es 100 % cuando no falta nada; mientras tanto el redondeo nunca llega a 100 ni baja de 1
    const progreso =
        hechas >= unidades
            ? 100
            : hechas === 0
                ? 0
                : Math.min(99, Math.max(1, Math.round((100 * hechas) / unidades)));
    const estado = estadoSegunProgreso(progreso);

    if (progreso === fila.progreso && estado === fila.estado) {
        return leerInscripcion(cliente, inscripcionId);
    }

    const actualizada = await cliente.query(
        `UPDATE inscripciones
            SET progreso = $2,
                estado = $3::text,
                completada_en = CASE WHEN $3::text = 'completada' THEN NOW() ELSE NULL END,
                actualizado_en = NOW()
        WHERE id = $1
        RETURNING ${COLUMNAS_INSCRIPCION}`,
        [inscripcionId, progreso, estado],
    );

    if (estado === "completada") {
        await cliente.query(
            `INSERT INTO constancias (inscripcion_id, codigo)
            VALUES ($1, $2)
            ON CONFLICT (inscripcion_id) DO NOTHING`,
            [inscripcionId, generarCodigo()],
        );
    }
    return actualizada.rows[0];
}

async function leerInscripcion(cliente, inscripcionId) {
    const resultado = await cliente.query(
        `SELECT ${COLUMNAS_INSCRIPCION} FROM inscripciones WHERE id = $1`,
        [inscripcionId],
    );
    return resultado.rows[0];
}

// Cuando el administrador cambia el contenido, se recalcula a quienes aún no terminaron.
// Las inscripciones completadas no se tocan: su constancia ya fue emitida.
export async function recalcularCapacitacion(cliente, capacitacionId, generarCodigo) {
    const pendientes = await cliente.query(
        `SELECT id FROM inscripciones
        WHERE capacitacion_id = $1 AND estado <> 'completada'
        ORDER BY id
        FOR UPDATE`,
        [capacitacionId],
    );
    for (const { id } of pendientes.rows) {
        await recalcularProgreso(cliente, id, generarCodigo);
    }
}

// ---------------------------------------------------------------------------
// Acciones del docente (cada una en una transacción)
// ---------------------------------------------------------------------------

// Bloquea la inscripción del docente. Devuelve null si no existe o no es suya.
async function bloquearInscripcion(cliente, id, usuarioId) {
    const actual = await cliente.query(
        `SELECT id, capacitacion_id, estado
        FROM inscripciones
        WHERE id = $1 AND usuario_id = $2
        FOR UPDATE`,
        [id, usuarioId],
    );
    return actual.rows[0] ?? null;
}

export async function marcarLeccionLeida({ id, usuarioId, leccionId, generarCodigo }) {
    const cliente = await pool.connect();
    try {
        await cliente.query("BEGIN");

        const inscripcion = await bloquearInscripcion(cliente, id, usuarioId);
        if (!inscripcion) {
            await cliente.query("ROLLBACK");
            return { resultado: "no_encontrada" };
        }
        if (inscripcion.estado === "completada") {
            await cliente.query("ROLLBACK");
            return { resultado: "ya_completada" };
        }

        // La lección debe ser de esta capacitación
        const leccion = await cliente.query(
            `SELECT 1
            FROM lecciones l JOIN modulos m ON m.id = l.modulo_id
            WHERE l.id = $1 AND m.capacitacion_id = $2`,
            [leccionId, inscripcion.capacitacion_id],
        );
        if (leccion.rowCount === 0) {
            await cliente.query("ROLLBACK");
            return { resultado: "leccion_no_encontrada" };
        }

        await cliente.query(
            `INSERT INTO progreso_leccion (inscripcion_id, leccion_id)
            VALUES ($1, $2)
            ON CONFLICT (inscripcion_id, leccion_id) DO NOTHING`,
            [id, leccionId],
        );

        const actualizada = await recalcularProgreso(cliente, id, generarCodigo);
        await cliente.query("COMMIT");
        return { resultado: "ok", inscripcion: actualizada };
    } catch (error) {
        await cliente.query("ROLLBACK");
        throw error;
    } finally {
        cliente.release();
    }
}

// Califica y guarda un intento. La nota se calcula aquí, en el servidor: el navegador nunca
// recibe cuál es la opción correcta. `calificar` recibe las filas (pregunta, opción, es_correcta)
// del módulo y devuelve { aciertos, total, nota, aprobado, detalle, respuestas }; si las respuestas
// no son válidas lanza un error y se deshace todo.
export async function registrarIntento({ id, usuarioId, moduloId, calificar, generarCodigo }) {
    const cliente = await pool.connect();
    try {
        await cliente.query("BEGIN");

        const inscripcion = await bloquearInscripcion(cliente, id, usuarioId);
        if (!inscripcion) {
            await cliente.query("ROLLBACK");
            return { resultado: "no_encontrada" };
        }
        if (inscripcion.estado === "completada") {
            await cliente.query("ROLLBACK");
            return { resultado: "ya_completada" };
        }

        const modulo = await cliente.query(
            `SELECT id FROM modulos WHERE id = $1 AND capacitacion_id = $2`,
            [moduloId, inscripcion.capacitacion_id],
        );
        if (modulo.rowCount === 0) {
            await cliente.query("ROLLBACK");
            return { resultado: "modulo_no_encontrado" };
        }

        const filas = await cliente.query(
            `SELECT p.id AS pregunta_id, o.id AS opcion_id, o.es_correcta
            FROM preguntas p JOIN opciones o ON o.pregunta_id = p.id
            WHERE p.modulo_id = $1
            ORDER BY p.orden, p.id, o.orden, o.id`,
            [moduloId],
        );
        if (filas.rowCount === 0) {
            await cliente.query("ROLLBACK");
            return { resultado: "sin_cuestionario" };
        }

        // Primero hay que leer todas las lecciones del módulo
        const lecciones = await cliente.query(
            `SELECT COUNT(*)::int AS total,
                    COUNT(pl.leccion_id)::int AS leidas
            FROM lecciones l
            LEFT JOIN progreso_leccion pl
                ON pl.leccion_id = l.id AND pl.inscripcion_id = $2
            WHERE l.modulo_id = $1`,
            [moduloId, id],
        );
        if (lecciones.rows[0].leidas < lecciones.rows[0].total) {
            await cliente.query("ROLLBACK");
            return { resultado: "lecciones_pendientes" };
        }

        const yaAprobado = await cliente.query(
            `SELECT 1 FROM intentos_cuestionario
            WHERE inscripcion_id = $1 AND modulo_id = $2 AND aprobado`,
            [id, moduloId],
        );
        if (yaAprobado.rowCount > 0) {
            await cliente.query("ROLLBACK");
            return { resultado: "ya_aprobado" };
        }

        const calificacion = calificar(filas.rows);

        await cliente.query(
            `INSERT INTO intentos_cuestionario
                (inscripcion_id, modulo_id, aciertos, total, nota, aprobado, respuestas)
            VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)`,
            [
                id,
                moduloId,
                calificacion.aciertos,
                calificacion.total,
                calificacion.nota,
                calificacion.aprobado,
                JSON.stringify(calificacion.respuestas),
            ],
        );

        // Un intento reprobado no cambia el progreso: solo cuenta el cuestionario aprobado
        const actualizada = await recalcularProgreso(cliente, id, generarCodigo);
        await cliente.query("COMMIT");
        return { resultado: "ok", calificacion, inscripcion: actualizada };
    } catch (error) {
        await cliente.query("ROLLBACK");
        throw error;
    } finally {
        cliente.release();
    }
}
