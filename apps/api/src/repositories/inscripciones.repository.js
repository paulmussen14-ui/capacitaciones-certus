import { query } from "../config/db.js";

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
                EXISTS (SELECT 1 FROM modulos m WHERE m.capacitacion_id = c.id) AS tiene_contenido,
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
