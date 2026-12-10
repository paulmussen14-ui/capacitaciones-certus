import { hoyISO } from './formato';

const MS_POR_DIA = 24 * 60 * 60 * 1000;

function aUTC(fechaISO) {
    const [anio, mes, dia] = fechaISO.split('-').map(Number);
    return Date.UTC(anio, mes - 1, dia);
}

// Días que faltan para una fecha AAAA-MM-DD (negativo si ya pasó, null si no hay fecha)
export function diasHasta(fechaISO) {
    if (!fechaISO) return null;
    return Math.round((aUTC(fechaISO) - aUTC(hoyISO())) / MS_POR_DIA);
}

// Texto y color (tono del Badge) según los días que faltan
export function describirPlazo(dias) {
    if (dias === null) return null;
    if (dias < 0) {
        return { texto: `Vencida hace ${-dias} ${dias === -1 ? 'día' : 'días'}`, tono: 'danger' };
    }
    if (dias === 0) return { texto: 'Vence hoy', tono: 'warning' };
    if (dias === 1) return { texto: 'Vence mañana', tono: 'warning' };
    if (dias <= 7) return { texto: `Vence en ${dias} días`, tono: 'warning' };
    return { texto: `Faltan ${dias} días`, tono: 'info' };
}
