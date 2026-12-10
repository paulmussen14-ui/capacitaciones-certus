import { randomUUID } from "node:crypto";
import {
    ConflictError,
    NotFoundError,
    ValidationError,
} from "../errors/AppError.js";
import * as capacitacionesRepository from "../repositories/capacitaciones.repository.js";
import * as inscripcionesRepository from "../repositories/inscripciones.repository.js";
import * as usuariosRepository from "../repositories/usuarios.repository.js";
import {
    enteroEnRango,
    enteroPositivo,
    fechaOpcional,
    idDesdeParametro,
} from "../utils/validacion.js";

const ID_MAXIMO = 2147483647;
const ESTADOS = ["pendiente", "en_curso", "completada"];
const MAXIMO_DOCENTES_POR_ASIGNACION = 200;

function nombreCompleto(usuario) {
    return `${usuario.nombres} ${usuario.apellidos}`;
}

// El estado sale del progreso, así nunca quedan combinaciones incoherentes
function estadoSegunProgreso(progreso) {
    if (progreso === 0) return "pendiente";
    if (progreso === 100) return "completada";
    return "en_curso";
}

// Código difícil de adivinar para la constancia (la verificación pública llega en la Etapa 5)
function generarCodigoConstancia() {
    return `CERT-${randomUUID().replaceAll("-", "").slice(0, 12).toUpperCase()}`;
}

function validarListaDeDocentes(valor) {
    if (!Array.isArray(valor) || valor.length === 0) {
        throw new ValidationError("Selecciona al menos un docente");
    }
    if (valor.length > MAXIMO_DOCENTES_POR_ASIGNACION) {
        throw new ValidationError(
        `Solo se puede asignar a ${MAXIMO_DOCENTES_POR_ASIGNACION} docentes a la vez`,
        );
    }
    const ids = valor.map((id) => enteroPositivo(id, "El docente", ID_MAXIMO));
    return [...new Set(ids)];
}

function filtroDeId(valor, nombreCampo) {
    if (valor === undefined || valor === "") return null;
    if (typeof valor !== "string") {
        throw new ValidationError(`${nombreCampo} no es válido`);
    }
    return idDesdeParametro(valor);
}

function filtroDeEstado(valor) {
    if (valor === undefined || valor === "") return null;
    if (!ESTADOS.includes(valor)) {
        throw new ValidationError("El estado debe ser pendiente, en_curso o completada");
    }
    return valor;
}

export function listar(consulta) {
    return inscripcionesRepository.listar({
        usuarioId: filtroDeId(consulta?.usuario_id, "El docente"),
        capacitacionId: filtroDeId(consulta?.capacitacion_id, "La capacitación"),
        estado: filtroDeEstado(consulta?.estado),
    });
}

export function listarDe(usuario) {
    return inscripcionesRepository.listarDeUsuario(usuario.id);
}

export async function asignar(datos) {
    const capacitacionId = enteroPositivo(
        datos?.capacitacion_id,
        "La capacitación",
        ID_MAXIMO,
    );
    const usuarioIds = validarListaDeDocentes(datos?.usuario_ids);
    const fechaLimite = fechaOpcional(datos?.fecha_limite, "La fecha límite");

    const capacitacion = await capacitacionesRepository.buscarPorId(capacitacionId);
    if (!capacitacion) throw new NotFoundError("Capacitación no encontrada");
    if (!capacitacion.activa) {
        throw new ValidationError("No se puede asignar una capacitación desactivada");
    }

    const docentes = await usuariosRepository.buscarDocentesActivosPorIds(usuarioIds);
    if (docentes.length !== usuarioIds.length) {
        throw new ValidationError(
        "Alguno de los docentes seleccionados no existe o está desactivado",
        );
    }

    const creadas = await inscripcionesRepository.asignar({
        capacitacionId,
        usuarioIds,
        fechaLimite,
    });

    // Los que ya la tenían asignada no se duplican: se avisan con su nombre
    const idsCreados = new Set(creadas.map((fila) => fila.usuario_id));
    const omitidos = docentes
        .filter((docente) => !idsCreados.has(docente.id))
        .map((docente) => ({ id: docente.id, nombre: nombreCompleto(docente) }));

    if (creadas.length === 0) {
        throw new ConflictError(
        omitidos.length === 1
            ? `${omitidos[0].nombre} ya tiene asignada esta capacitación`
            : "Todos los docentes seleccionados ya tenían asignada esta capacitación",
        );
    }

    return { asignadas: creadas.length, omitidos };
}

export async function actualizarProgreso(id, usuario, datos) {
    const progreso = enteroEnRango(datos?.progreso, "El progreso", 0, 100);

    // El dueño se comprueba en la propia consulta: de otro docente se responde "no encontrada"
    const { resultado, inscripcion } =
        await inscripcionesRepository.actualizarProgreso({
        id,
        usuarioId: usuario.id,
        progreso,
        estado: estadoSegunProgreso(progreso),
        codigoConstancia: generarCodigoConstancia(),
        });

    if (resultado === "no_encontrada") {
        throw new NotFoundError("Inscripción no encontrada");
    }
    if (resultado === "ya_completada") {
        throw new ConflictError(
        "Esta capacitación ya está completada y su progreso no se puede modificar",
        );
    }
    return inscripcion;
}
