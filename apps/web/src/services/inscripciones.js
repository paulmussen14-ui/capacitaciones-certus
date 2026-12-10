import { apiFetch } from './api';

// Administrador: lista con filtros opcionales { usuario_id, capacitacion_id, estado }
export async function listarInscripciones(filtros = {}) {
    const parametros = new URLSearchParams();
    for (const [clave, valor] of Object.entries(filtros)) {
        if (valor) parametros.set(clave, valor);
    }
    const texto = parametros.toString();
    const datos = await apiFetch(`/inscripciones${texto ? `?${texto}` : ''}`);
    return datos.inscripciones;
}

// Administrador: devuelve { asignadas, omitidos } (omitidos = los que ya la tenían)
export async function asignarCapacitacion({ capacitacion_id, usuario_ids, fecha_limite }) {
    return apiFetch('/inscripciones', {
        method: 'POST',
        body: JSON.stringify({ capacitacion_id, usuario_ids, fecha_limite: fecha_limite || null }),
    });
}

// Docente: sus propias capacitaciones
export async function listarMisInscripciones() {
    const datos = await apiFetch('/inscripciones/mias');
    return datos.inscripciones;
}

// Docente: actualiza el progreso de una de sus inscripciones
export async function actualizarProgreso(id, progreso) {
    const datos = await apiFetch(`/inscripciones/${id}/progreso`, {
        method: 'PATCH',
        body: JSON.stringify({ progreso }),
    });
    return datos.inscripcion;
}
