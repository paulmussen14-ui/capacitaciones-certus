import { query } from "../config/db.js";

// Cada fila trae lo necesario para listar, descargar y verificar una constancia
const SELECCION = `SELECT k.id, k.codigo, k.inscripcion_id,
        to_char(k.emitida_en, 'YYYY-MM-DD') AS emitida_en,
        i.usuario_id, i.estado,
        u.nombres, u.apellidos,
        c.titulo, c.duracion_horas, c.instructor, c.sede
    FROM constancias k
    JOIN inscripciones i ON i.id = k.inscripcion_id
    JOIN usuarios u ON u.id = i.usuario_id
    JOIN capacitaciones c ON c.id = i.capacitacion_id`;

// Las constancias de un docente, la más reciente primero
export async function listarDeUsuario(usuarioId) {
    const resultado = await query(
        `${SELECCION}
        WHERE i.usuario_id = $1
        ORDER BY k.emitida_en DESC, k.id DESC`,
        [usuarioId],
    );
    return resultado.rows;
}

export async function buscarPorId(id) {
    const resultado = await query(`${SELECCION} WHERE k.id = $1`, [id]);
    return resultado.rows[0] ?? null;
}

export async function buscarPorCodigo(codigo) {
    const resultado = await query(`${SELECCION} WHERE k.codigo = $1`, [codigo]);
    return resultado.rows[0] ?? null;
}
