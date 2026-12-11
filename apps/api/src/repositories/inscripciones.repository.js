import { pool, query } from "../config/db.js";

const COLUMNAS = `i.id, i.usuario_id, i.capacitacion_id, i.estado, i.progreso,
    to_char(i.fecha_limite, 'YYYY-MM-DD') AS fecha_limite,
    i.asignada_en, i.completada_en, i.actualizado_en`;

// Lista del administrador: cada fila trae quién y qué capacitación (todos los filtros son opcionales)
export async function listar({ usuarioId = null, capacitacionId = null, estado = null } = {}) {
    const resultado = await query(
        `SELECT ${COLUMNAS},
                u.nombres, u.apellidos, u.correo,
                c.titulo, c.duracion_horas
        FROM inscripciones i
        JOIN usuarios u ON u.id = i.usuario_id
        JOIN capacitaciones c ON c.id = i.capacitacion_id
        WHERE ($1::int IS NULL OR i.usuario_id = $1)
            AND ($2::int IS NULL OR i.capacitacion_id = $2)
            AND ($3::text IS NULL OR i.estado = $3)
        ORDER BY i.asignada_en DESC, i.id DESC`,
        [usuarioId, capacitacionId, estado],
    );
    return resultado.rows;
}

// "Mis capacitaciones" del docente: sin completar primero, luego por fecha de asignación
export async function listarDeUsuario(usuarioId) {
    const resultado = await query(
        `SELECT ${COLUMNAS},
                c.titulo, c.descripcion, c.duracion_horas, c.instructor, c.sede,
                c.imagen_url,
                to_char(c.fecha_inicio, 'YYYY-MM-DD') AS fecha_inicio,
                to_char(c.fecha_fin, 'YYYY-MM-DD') AS fecha_fin,
                EXISTS (SELECT 1 FROM constancias k WHERE k.inscripcion_id = i.id) AS tiene_constancia,
                (SELECT k.id FROM constancias k WHERE k.inscripcion_id = i.id) AS constancia_id
        FROM inscripciones i
        JOIN capacitaciones c ON c.id = i.capacitacion_id
        WHERE i.usuario_id = $1
        ORDER BY (i.estado = 'completada'), i.asignada_en DESC, i.id DESC`,
        [usuarioId],
    );
    return resultado.rows;
}

// Una sola sentencia: crea las asignaciones nuevas y se salta las que ya existían
export async function asignar({ capacitacionId, usuarioIds, fechaLimite = null }) {
    const resultado = await query(
        `INSERT INTO inscripciones (usuario_id, capacitacion_id, fecha_limite)
        SELECT unnest($1::int[]), $2, $3
        ON CONFLICT (usuario_id, capacitacion_id) DO NOTHING
        RETURNING id, usuario_id`,
        [usuarioIds, capacitacionId, fechaLimite],
    );
    return resultado.rows;
}

// Guarda el progreso y, si llega a 100 %, emite la constancia en la misma transacción:
// o se guardan las dos cosas o no se guarda ninguna.
export async function actualizarProgreso({ id, usuarioId, progreso, estado, codigoConstancia }) {
    const cliente = await pool.connect();
    try {
        await cliente.query("BEGIN");

        // FOR UPDATE bloquea la fila: dos envíos a la vez no pueden emitir dos constancias
        const actual = await cliente.query(
            `SELECT estado
            FROM inscripciones
            WHERE id = $1 AND usuario_id = $2
            FOR UPDATE`,
            [id, usuarioId],
        );
        if (!actual.rows[0]) {
            await cliente.query("ROLLBACK");
            return { resultado: "no_encontrada" };
        }
        if (actual.rows[0].estado === "completada") {
            await cliente.query("ROLLBACK");
            return { resultado: "ya_completada" };
        }

        const actualizada = await cliente.query(
            `UPDATE inscripciones i
                SET progreso = $2,
                    estado = $3::text,
                    completada_en = CASE WHEN $3::text = 'completada' THEN NOW() ELSE NULL END,
                    actualizado_en = NOW()
            WHERE i.id = $1
            RETURNING ${COLUMNAS}`,
            [id, progreso, estado],
        );

        if (estado === "completada") {
            await cliente.query(
                `INSERT INTO constancias (inscripcion_id, codigo)
                VALUES ($1, $2)`,
                [id, codigoConstancia],
            );
        }

        await cliente.query("COMMIT");
        return { resultado: "ok", inscripcion: actualizada.rows[0] };
    } catch (error) {
        await cliente.query("ROLLBACK");
        throw error;
    } finally {
        cliente.release();
    }
}
