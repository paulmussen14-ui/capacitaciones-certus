import { apiFetch } from './api';

// Docente: el curso de una de sus inscripciones (módulos, lecciones y cuestionarios)
export function obtenerCurso(inscripcionId) {
    return apiFetch(`/inscripciones/${inscripcionId}/curso`);
}

// Devuelve { inscripcion } con el progreso recalculado
export function marcarLeccionLeida(inscripcionId, leccionId) {
    return apiFetch(`/inscripciones/${inscripcionId}/lecciones/${leccionId}/leida`, {
        method: 'POST',
    });
}

// respuestas: { [preguntaId]: opcionId }. Devuelve { resultado, inscripcion }
export function responderCuestionario(inscripcionId, moduloId, respuestas) {
    return apiFetch(`/inscripciones/${inscripcionId}/modulos/${moduloId}/cuestionario`, {
        method: 'POST',
        body: JSON.stringify({ respuestas }),
    });
}
