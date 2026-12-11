import { ValidationError } from "../errors/AppError.js";
import * as reportesRepository from "../repositories/reportes.repository.js";
import { aCsv } from "../utils/csv.js";
import { fechaOpcional, idDesdeParametro, textoOpcional } from "../utils/validacion.js";

const ESTADOS = {
    pendiente: "Pendiente",
    en_curso: "En curso",
    completada: "Completada",
};

function idOpcional(valor, nombreCampo) {
    if (valor === undefined || valor === "") return null;
    if (typeof valor !== "string") {
        throw new ValidationError(`${nombreCampo} no es válido`);
    }
    return idDesdeParametro(valor);
}

// Todos los filtros son opcionales y se pueden combinar
function validarFiltros(consulta = {}) {
    const estado = consulta.estado === undefined || consulta.estado === "" ? null : consulta.estado;
    if (estado !== null && !Object.hasOwn(ESTADOS, estado)) {
        throw new ValidationError("El estado debe ser pendiente, en_curso o completada");
    }

    const desde = fechaOpcional(consulta.desde, "La fecha «desde»");
    const hasta = fechaOpcional(consulta.hasta, "La fecha «hasta»");
    if (desde && hasta && desde > hasta) {
        throw new ValidationError("La fecha «desde» no puede ser posterior a la fecha «hasta»");
    }

    return {
        sede: textoOpcional(consulta.sede, "La sede", 100),
        programa: textoOpcional(consulta.programa, "El programa", 100),
        usuarioId: idOpcional(consulta.usuario_id, "El docente"),
        capacitacionId: idOpcional(consulta.capacitacion_id, "La capacitación"),
        estado,
        desde,
        hasta,
    };
}

export async function obtenerResumen(consulta) {
    const totales = await reportesRepository.resumen(validarFiltros(consulta));
    const porcentaje =
        totales.inscripciones === 0
            ? 0
            : Math.round((totales.completadas * 100) / totales.inscripciones);
    return { ...totales, porcentaje_cumplimiento: porcentaje };
}

export function obtenerCumplimiento(consulta) {
    return reportesRepository.cumplimiento(validarFiltros(consulta));
}

const COLUMNAS_CSV = [
    { titulo: "Apellidos", valor: (f) => f.apellidos },
    { titulo: "Nombres", valor: (f) => f.nombres },
    { titulo: "Correo", valor: (f) => f.correo },
    { titulo: "Sede", valor: (f) => f.sede },
    { titulo: "Programa", valor: (f) => f.programa },
    { titulo: "Capacitación", valor: (f) => f.titulo },
    { titulo: "Estado", valor: (f) => ESTADOS[f.estado] },
    { titulo: "Progreso (%)", valor: (f) => f.progreso },
    { titulo: "Fecha límite", valor: (f) => f.fecha_limite },
    { titulo: "Asignada", valor: (f) => f.asignada },
    { titulo: "Completada", valor: (f) => f.completada },
];

// El CSV usa exactamente los mismos filtros que la pantalla
export async function exportarCsv(consulta) {
    const filas = await obtenerCumplimiento(consulta);
    // Fecha de hoy en hora de Lima (formato AAAA-MM-DD), no en UTC
    const hoy = new Date().toLocaleDateString("en-CA", { timeZone: "America/Lima" });
    return { nombre: `cumplimiento-${hoy}.csv`, contenido: aCsv(COLUMNAS_CSV, filas) };
}
