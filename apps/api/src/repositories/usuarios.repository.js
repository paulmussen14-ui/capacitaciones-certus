import { query } from "../config/db.js";
import { escaparLike } from "../utils/validacion.js";


const COLUMNAS_PUBLICAS =
    "id, nombres, apellidos, correo, rol, sede, programa, foto_url, activo, estado_registro, creado_en";

export async function buscarPorCorreo(correo) {
    const resultado = await query(
        `SELECT ${COLUMNAS_PUBLICAS}, password_hash
        FROM usuarios
        WHERE correo = $1`,
        [correo],
    );
    return resultado.rows[0] ?? null;
}

export async function buscarPorId(id) {
    const resultado = await query(
        `SELECT ${COLUMNAS_PUBLICAS}
        FROM usuarios
        WHERE id = $1`,
        [id],
    );
    return resultado.rows[0] ?? null;
}

// Para la lista del administrador: datos públicos + resumen de su avance
const COLUMNAS_LISTADO = `${COLUMNAS_PUBLICAS},
    (SELECT COUNT(*)::int FROM inscripciones i
        WHERE i.usuario_id = usuarios.id) AS asignadas,
    (SELECT COUNT(*)::int FROM inscripciones i
        WHERE i.usuario_id = usuarios.id AND i.estado = 'completada') AS completadas,
    (SELECT COALESCE(ROUND(AVG(i.progreso)), 0)::int FROM inscripciones i
        WHERE i.usuario_id = usuarios.id) AS progreso_promedio`;

export async function listar(busqueda = "") {
    const patron = busqueda ? `%${escaparLike(busqueda)}%` : null;
    const resultado = await query(
        `SELECT ${COLUMNAS_LISTADO}
        FROM usuarios
        WHERE ($1::text IS NULL
            OR nombres ILIKE $1
            OR apellidos ILIKE $1
            OR correo ILIKE $1)
        ORDER BY apellidos, nombres`,
        [patron],
    );
    return resultado.rows;
}

export async function crear({
    nombres,
    apellidos,
    correo,
    passwordHash,
    rol,
    sede = null,
    programa = null,
    }) {
    const resultado = await query(
        `INSERT INTO usuarios (nombres, apellidos, correo, password_hash, rol, sede, programa)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING ${COLUMNAS_PUBLICAS}`,
        [nombres, apellidos, correo, passwordHash, rol, sede, programa],
    );
    return resultado.rows[0];
}

// Auto-registro de un docente: queda 'pendiente' hasta que el administrador lo apruebe.
// Si el correo ya existe no se toca nada y se devuelve null (sin revelar nada al visitante).
export async function registrarDocente({
    nombres,
    apellidos,
    correo,
    passwordHash,
    sede = null,
    programa = null,
}) {
    const resultado = await query(
        `INSERT INTO usuarios
            (nombres, apellidos, correo, password_hash, rol, sede, programa, estado_registro)
        VALUES ($1, $2, $3, $4, 'docente', $5, $6, 'pendiente')
        ON CONFLICT (correo) DO NOTHING
        RETURNING ${COLUMNAS_PUBLICAS}`,
        [nombres, apellidos, correo, passwordHash, sede, programa],
    );
    return resultado.rows[0] ?? null;
}

// El administrador resuelve una solicitud de registro (aprobar o rechazar)
export async function cambiarEstadoRegistro(id, estadoRegistro) {
    const resultado = await query(
        `UPDATE usuarios
            SET estado_registro = $2
        WHERE id = $1
        RETURNING ${COLUMNAS_PUBLICAS}`,
        [id, estadoRegistro],
    );
    return resultado.rows[0] ?? null;
}

export async function actualizar(
    id,
    { nombres, apellidos, correo, rol, sede, programa, passwordHash = null },
) {
    const resultado = await query(
        `UPDATE usuarios
            SET nombres = $2,
                apellidos = $3,
                correo = $4,
                rol = $5,
                sede = $6,
                programa = $7,
                password_hash = COALESCE($8, password_hash)
        WHERE id = $1
        RETURNING ${COLUMNAS_PUBLICAS}`,
        [id, nombres, apellidos, correo, rol, sede, programa, passwordHash],
    );
    return resultado.rows[0] ?? null;
}

export async function cambiarEstado(id, activo) {
    const resultado = await query(
        `UPDATE usuarios
            SET activo = $2
        WHERE id = $1
        RETURNING ${COLUMNAS_PUBLICAS}`,
        [id, activo],
    );
    return resultado.rows[0] ?? null;
}

export async function actualizarFoto(id, fotoUrl) {
    const resultado = await query(
        `UPDATE usuarios
            SET foto_url = $2
        WHERE id = $1
        RETURNING ${COLUMNAS_PUBLICAS}`,
        [id, fotoUrl],
    );
    return resultado.rows[0] ?? null;
}


// Para asignar capacitaciones: solo cuentas de docentes que estén activas
export async function buscarDocentesActivosPorIds(ids) {
    const resultado = await query(
        `SELECT id, nombres, apellidos
        FROM usuarios
        WHERE id = ANY($1::int[]) AND rol = 'docente' AND activo
            AND estado_registro = 'aprobado'`,
        [ids],
    );
    return resultado.rows;
}

export async function capacitacionesDeUsuario(id) {
    const resultado = await query(
        `SELECT c.id AS capacitacion_id, c.titulo, c.duracion_horas, c.imagen_url,
                i.estado, i.progreso, i.completada_en,
                to_char(i.fecha_limite, 'YYYY-MM-DD') AS fecha_limite
        FROM inscripciones i
        JOIN capacitaciones c ON c.id = i.capacitacion_id
        WHERE i.usuario_id = $1
        ORDER BY (i.estado = 'completada'), i.asignada_en DESC`,
        [id],
    );
    return resultado.rows;
}
