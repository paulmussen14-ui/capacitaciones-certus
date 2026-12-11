import { query } from "../config/db.js";

// Arma el WHERE solo con los filtros que llegaron. Los valores van siempre como
// parámetros ($1, $2...) y nunca se concatenan al texto SQL.
function construirFiltro(filtros) {
    const condiciones = [];
    const valores = [];

    function agregar(condicion, valor) {
        valores.push(valor);
        condiciones.push(condicion.replace("?", `$${valores.length}`));
    }

    if (filtros.sede) agregar("u.sede = ?", filtros.sede);
    if (filtros.programa) agregar("u.programa = ?", filtros.programa);
    if (filtros.usuarioId) agregar("i.usuario_id = ?", filtros.usuarioId);
    if (filtros.capacitacionId) agregar("i.capacitacion_id = ?", filtros.capacitacionId);
    if (filtros.estado) agregar("i.estado = ?", filtros.estado);
    // El rango de fechas es sobre el día en que se asignó la capacitación (ambos extremos incluidos)
    if (filtros.desde) agregar("i.asignada_en::date >= ?::date", filtros.desde);
    if (filtros.hasta) agregar("i.asignada_en::date <= ?::date", filtros.hasta);

    return {
        where: condiciones.length > 0 ? `WHERE ${condiciones.join(" AND ")}` : "",
        valores,
    };
}

const DESDE = `FROM inscripciones i
    JOIN usuarios u ON u.id = i.usuario_id
    JOIN capacitaciones c ON c.id = i.capacitacion_id`;

export async function resumen(filtros) {
    const { where, valores } = construirFiltro(filtros);
    const resultado = await query(
        `SELECT COUNT(*)::int AS inscripciones,
                COUNT(*) FILTER (WHERE i.estado = 'completada')::int AS completadas,
                COUNT(*) FILTER (WHERE i.estado = 'en_curso')::int AS en_curso,
                COUNT(*) FILTER (WHERE i.estado = 'pendiente')::int AS pendientes
        ${DESDE}
        ${where}`,
        valores,
    );
    return resultado.rows[0];
}

export async function cumplimiento(filtros) {
    const { where, valores } = construirFiltro(filtros);
    const resultado = await query(
        `SELECT i.id, i.usuario_id, i.capacitacion_id,
                u.nombres, u.apellidos, u.correo, u.sede, u.programa,
                c.titulo,
                i.estado, i.progreso,
                to_char(i.fecha_limite, 'YYYY-MM-DD') AS fecha_limite,
                to_char(i.asignada_en, 'YYYY-MM-DD') AS asignada,
                to_char(i.completada_en, 'YYYY-MM-DD') AS completada
        ${DESDE}
        ${where}
        ORDER BY u.apellidos, u.nombres, c.titulo, i.id`,
        valores,
    );
    return resultado.rows;
}
