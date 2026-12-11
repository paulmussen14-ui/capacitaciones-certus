import { pool, query } from "../config/db.js";
import { recalcularCapacitacion } from "./curso.repository.js";

// Contenido completo para el administrador (aquí sí se ve cuál opción es la correcta)
export async function listarContenido(capacitacionId) {
    const [modulos, lecciones, preguntas, opciones] = await Promise.all([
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
            `SELECT o.id, o.pregunta_id, o.orden, o.texto, o.es_correcta
            FROM opciones o
            JOIN preguntas p ON p.id = o.pregunta_id
            JOIN modulos m ON m.id = p.modulo_id
            WHERE m.capacitacion_id = $1 ORDER BY o.orden, o.id`,
            [capacitacionId],
        ),
    ]);

    return {
        modulos: modulos.rows,
        lecciones: lecciones.rows,
        preguntas: preguntas.rows,
        opciones: opciones.rows,
    };
}

// Las lecciones se comparan por id para no perder lo que ya leyeron los docentes:
// las que traen id se actualizan, las nuevas se crean y las que ya no vienen se borran.
async function sincronizarLecciones(cliente, moduloId, lecciones) {
    const existentes = await cliente.query(`SELECT id FROM lecciones WHERE modulo_id = $1`, [moduloId]);
    const ids = new Set(existentes.rows.map((fila) => fila.id));

    if (lecciones.some((leccion) => leccion.id !== null && !ids.has(leccion.id))) {
        return false;
    }

    const conservar = lecciones.filter((leccion) => leccion.id !== null).map((leccion) => leccion.id);
    await cliente.query(
        `DELETE FROM lecciones WHERE modulo_id = $1 AND NOT (id = ANY($2::int[]))`,
        [moduloId, conservar],
    );

    for (const [indice, leccion] of lecciones.entries()) {
        if (leccion.id !== null) {
            await cliente.query(
                `UPDATE lecciones SET orden = $2, titulo = $3, contenido = $4 WHERE id = $1`,
                [leccion.id, indice + 1, leccion.titulo, leccion.contenido],
            );
        } else {
            await cliente.query(
                `INSERT INTO lecciones (modulo_id, orden, titulo, contenido) VALUES ($1, $2, $3, $4)`,
                [moduloId, indice + 1, leccion.titulo, leccion.contenido],
            );
        }
    }
    return true;
}

// Las preguntas se reemplazan completas: nada más las referencia (los intentos guardan sus
// respuestas como texto) y así no hay choques con la regla de "una sola opción correcta".
async function reemplazarPreguntas(cliente, moduloId, preguntas) {
    await cliente.query(`DELETE FROM preguntas WHERE modulo_id = $1`, [moduloId]);

    for (const [indicePregunta, pregunta] of preguntas.entries()) {
        const creada = await cliente.query(
            `INSERT INTO preguntas (modulo_id, orden, enunciado) VALUES ($1, $2, $3) RETURNING id`,
            [moduloId, indicePregunta + 1, pregunta.enunciado],
        );
        for (const [indiceOpcion, opcion] of pregunta.opciones.entries()) {
            await cliente.query(
                `INSERT INTO opciones (pregunta_id, orden, texto, es_correcta) VALUES ($1, $2, $3, $4)`,
                [creada.rows[0].id, indiceOpcion + 1, opcion.texto, opcion.esCorrecta],
            );
        }
    }
}

// Crea (moduloId = null) o actualiza un módulo con todo su contenido, en una sola transacción.
// Luego recalcula el avance de quienes aún no terminaron la capacitación.
export async function guardarModulo({
    capacitacionId,
    moduloId = null,
    titulo,
    lecciones,
    preguntas,
    generarCodigo,
}) {
    const cliente = await pool.connect();
    try {
        await cliente.query("BEGIN");

        let id = moduloId;
        let capacitacion = capacitacionId;

        if (id === null) {
            // Se bloquea la capacitación para que dos altas a la vez no repitan el número de orden
            const existe = await cliente.query(
                `SELECT id FROM capacitaciones WHERE id = $1 FOR UPDATE`,
                [capacitacionId],
            );
            if (existe.rowCount === 0) {
                await cliente.query("ROLLBACK");
                return { resultado: "no_encontrada" };
            }
            const creado = await cliente.query(
                `INSERT INTO modulos (capacitacion_id, orden, titulo)
                VALUES ($1, (SELECT COALESCE(MAX(orden), 0) + 1 FROM modulos WHERE capacitacion_id = $1), $2)
                RETURNING id`,
                [capacitacionId, titulo],
            );
            id = creado.rows[0].id;
        } else {
            const actual = await cliente.query(
                `UPDATE modulos SET titulo = $2 WHERE id = $1 RETURNING capacitacion_id`,
                [id, titulo],
            );
            if (actual.rowCount === 0) {
                await cliente.query("ROLLBACK");
                return { resultado: "no_encontrado" };
            }
            capacitacion = actual.rows[0].capacitacion_id;
        }

        if (!(await sincronizarLecciones(cliente, id, lecciones))) {
            await cliente.query("ROLLBACK");
            return { resultado: "leccion_ajena" };
        }
        await reemplazarPreguntas(cliente, id, preguntas);
        await recalcularCapacitacion(cliente, capacitacion, generarCodigo);

        await cliente.query("COMMIT");
        return { resultado: "ok", moduloId: id };
    } catch (error) {
        await cliente.query("ROLLBACK");
        throw error;
    } finally {
        cliente.release();
    }
}

export async function eliminarModulo({ moduloId, generarCodigo }) {
    const cliente = await pool.connect();
    try {
        await cliente.query("BEGIN");

        const borrado = await cliente.query(
            `DELETE FROM modulos WHERE id = $1 RETURNING capacitacion_id`,
            [moduloId],
        );
        if (borrado.rowCount === 0) {
            await cliente.query("ROLLBACK");
            return { resultado: "no_encontrado" };
        }

        // Renumera para no dejar huecos (1, 2, 3...)
        await cliente.query(
            `UPDATE modulos m SET orden = n.nuevo
               FROM (SELECT id, ROW_NUMBER() OVER (ORDER BY orden, id) AS nuevo
                       FROM modulos WHERE capacitacion_id = $1) n
              WHERE m.id = n.id AND m.orden <> n.nuevo`,
            [borrado.rows[0].capacitacion_id],
        );

        await recalcularCapacitacion(cliente, borrado.rows[0].capacitacion_id, generarCodigo);
        await cliente.query("COMMIT");
        return { resultado: "ok" };
    } catch (error) {
        await cliente.query("ROLLBACK");
        throw error;
    } finally {
        cliente.release();
    }
}

// Sube o baja un módulo un lugar. Se renumeran todos (1, 2, 3...) para no depender de huecos.
export async function moverModulo({ moduloId, direccion }) {
    const cliente = await pool.connect();
    try {
        await cliente.query("BEGIN");

        const modulo = await cliente.query(
            `SELECT capacitacion_id FROM modulos WHERE id = $1`,
            [moduloId],
        );
        if (modulo.rowCount === 0) {
            await cliente.query("ROLLBACK");
            return { resultado: "no_encontrado" };
        }

        const hermanos = await cliente.query(
            `SELECT id FROM modulos WHERE capacitacion_id = $1 ORDER BY orden, id FOR UPDATE`,
            [modulo.rows[0].capacitacion_id],
        );
        const ids = hermanos.rows.map((fila) => fila.id);
        const posicion = ids.indexOf(moduloId);
        const destino = direccion === "arriba" ? posicion - 1 : posicion + 1;

        if (destino < 0 || destino >= ids.length) {
            await cliente.query("ROLLBACK");
            return { resultado: "sin_cambio" };
        }

        [ids[posicion], ids[destino]] = [ids[destino], ids[posicion]];
        for (const [indice, id] of ids.entries()) {
            await cliente.query(`UPDATE modulos SET orden = $2 WHERE id = $1`, [id, indice + 1]);
        }

        await cliente.query("COMMIT");
        return { resultado: "ok" };
    } catch (error) {
        await cliente.query("ROLLBACK");
        throw error;
    } finally {
        cliente.release();
    }
}
