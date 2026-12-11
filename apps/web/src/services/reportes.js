import { apiFetch } from './api';

// Convierte los filtros del formulario en texto de consulta (solo los que tienen valor).
// Es un texto estable: sirve de clave para que useLista recargue cuando cambia un filtro.
export function consultaDeFiltros(filtros = {}) {
    const parametros = new URLSearchParams();
    for (const [clave, valor] of Object.entries(filtros)) {
        if (valor) parametros.set(clave, valor);
    }
    return parametros.toString();
}

function conConsulta(ruta, consulta) {
    return consulta ? `${ruta}?${consulta}` : ruta;
}

export async function obtenerResumen(consulta = '') {
    const datos = await apiFetch(conConsulta('/reportes/resumen', consulta));
    return datos.resumen;
}

export async function obtenerCumplimiento(consulta = '') {
    const datos = await apiFetch(conConsulta('/reportes/cumplimiento', consulta));
    return datos.cumplimiento;
}

// Descarga el CSV con los mismos filtros (apiFetch solo lee JSON, por eso aquí va fetch directo)
export async function descargarCumplimientoCsv(consulta = '') {
    const respuesta = await fetch(`/api${conConsulta('/reportes/cumplimiento/exportar', consulta)}`, {
        credentials: 'include',
    });

    if (!respuesta.ok) {
        let mensaje = 'No se pudo exportar el reporte';
        try {
            const datos = await respuesta.json();
            mensaje = datos?.error?.message || mensaje;
        } catch {
            // La respuesta no era JSON: se queda el mensaje general
        }
        throw new Error(mensaje);
    }

    const cabecera = respuesta.headers.get('Content-Disposition') ?? '';
    const nombre = /filename="([^"]+)"/.exec(cabecera)?.[1] ?? 'cumplimiento.csv';

    const url = URL.createObjectURL(await respuesta.blob());
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = nombre;
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
    URL.revokeObjectURL(url);
}
