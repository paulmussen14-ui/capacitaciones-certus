import { apiFetch } from './api';

// Administrador: contenido completo de una capacitación (incluye las respuestas correctas)
export function obtenerContenido(capacitacionId) {
    return apiFetch(`/capacitaciones/${capacitacionId}/contenido`);
}

export async function crearModulo(capacitacionId, modulo) {
    const datos = await apiFetch(`/capacitaciones/${capacitacionId}/modulos`, {
        method: 'POST',
        body: JSON.stringify(modulo),
    });
    return datos.modulo;
}

export async function actualizarModulo(id, modulo) {
    const datos = await apiFetch(`/modulos/${id}`, {
        method: 'PUT',
        body: JSON.stringify(modulo),
    });
    return datos.modulo;
}

export function eliminarModulo(id) {
    return apiFetch(`/modulos/${id}`, { method: 'DELETE' });
}

// direccion: 'arriba' | 'abajo'
export function moverModulo(id, direccion) {
    return apiFetch(`/modulos/${id}/mover`, {
        method: 'PATCH',
        body: JSON.stringify({ direccion }),
    });
}
