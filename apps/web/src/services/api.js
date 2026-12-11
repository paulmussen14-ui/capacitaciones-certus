// Evento que se emite cuando el servidor responde 401 con una sesión que ya estaba iniciada
export const EVENTO_SESION_VENCIDA = 'sesion-vencida';

export async function apiFetch(path, options = {}) {
    // Con FormData (subida de archivos) el navegador pone solo el Content-Type
    const esArchivo = options.body instanceof FormData;
    let response;
    try {
        response = await fetch(`/api${path}`, {
        headers: esArchivo ? {} : { 'Content-Type': 'application/json' },
        credentials: 'include',
        ...options,
        });
    } catch {
        throw new Error('No se pudo conectar con el servidor');
    }

    const data = await response.json().catch(() => null);

    if (!response.ok) {
        // El login (clave incorrecta) y la comprobación inicial de sesión también devuelven 401
        // y no significan "sesión vencida": solo avisamos en el resto de las rutas.
        if (response.status === 401 && path !== '/auth/login' && path !== '/auth/me') {
            window.dispatchEvent(new Event(EVENTO_SESION_VENCIDA));
        }
        const error = new Error(data?.error?.message || 'Error de conexión con el servidor');
        error.codigo = data?.error?.code;
        throw error;
    }
    return data;
}
