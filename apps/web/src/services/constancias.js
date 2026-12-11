import { apiFetch } from './api';

// Docente: sus constancias emitidas
export async function listarMisConstancias() {
    const datos = await apiFetch('/constancias/mias');
    return datos.constancias;
}

// Público: { valida: true, constancia } o { valida: false }
export async function verificarConstancia(codigo) {
    return apiFetch(`/constancias/verificar/${encodeURIComponent(codigo.trim())}`);
}

// Descarga el PDF (apiFetch solo lee JSON, por eso aquí se usa fetch directo)
export async function descargarConstancia(id) {
    const respuesta = await fetch(`/api/constancias/${id}/descargar`, { credentials: 'include' });

    if (!respuesta.ok) {
        let mensaje = 'No se pudo descargar la constancia';
        try {
            const datos = await respuesta.json();
            mensaje = datos?.error?.message || mensaje;
        } catch {
            // La respuesta no era JSON: se queda el mensaje general
        }
        throw new Error(mensaje);
    }

    const cabecera = respuesta.headers.get('Content-Disposition') ?? '';
    const nombre = /filename="([^"]+)"/.exec(cabecera)?.[1] ?? `constancia-${id}.pdf`;

    const url = URL.createObjectURL(await respuesta.blob());
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = nombre;
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
    URL.revokeObjectURL(url);
}
