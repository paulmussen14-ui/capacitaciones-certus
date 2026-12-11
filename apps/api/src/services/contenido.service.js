import { NotFoundError, ValidationError } from "../errors/AppError.js";
import * as capacitacionesRepository from "../repositories/capacitaciones.repository.js";
import * as contenidoRepository from "../repositories/contenido.repository.js";
import { generarCodigoConstancia } from "../utils/codigos.js";
import { enteroPositivo, textoObligatorio } from "../utils/validacion.js";

const ID_MAXIMO = 2147483647;
const MAXIMO_LECCIONES = 30;
const MAXIMO_PREGUNTAS = 30;
const MINIMO_OPCIONES = 2;
const MAXIMO_OPCIONES = 6;

function validarLecciones(valor) {
    if (!Array.isArray(valor) || valor.length === 0) {
        throw new ValidationError("Agrega al menos una lección al módulo");
    }
    if (valor.length > MAXIMO_LECCIONES) {
        throw new ValidationError(`Un módulo no puede tener más de ${MAXIMO_LECCIONES} lecciones`);
    }

    const vistos = new Set();
    return valor.map((leccion, indice) => {
        const numero = indice + 1;
        const l = leccion ?? {};

        let id = null;
        if (l.id !== undefined && l.id !== null) {
            id = enteroPositivo(l.id, `El identificador de la lección ${numero}`, ID_MAXIMO);
            if (vistos.has(id)) {
                throw new ValidationError(`La lección ${numero} está repetida`);
            }
            vistos.add(id);
        }

        return {
            id,
            titulo: textoObligatorio(l.titulo, `El título de la lección ${numero}`, 200),
            contenido: textoObligatorio(l.contenido, `El contenido de la lección ${numero}`, 10000),
        };
    });
}

function validarPreguntas(valor) {
    if (valor === undefined || valor === null) return [];
    if (!Array.isArray(valor)) {
        throw new ValidationError("Las preguntas no son válidas");
    }
    if (valor.length > MAXIMO_PREGUNTAS) {
        throw new ValidationError(`Un módulo no puede tener más de ${MAXIMO_PREGUNTAS} preguntas`);
    }

    return valor.map((pregunta, indice) => {
        const numero = indice + 1;
        const p = pregunta ?? {};

        if (
            !Array.isArray(p.opciones) ||
            p.opciones.length < MINIMO_OPCIONES ||
            p.opciones.length > MAXIMO_OPCIONES
        ) {
            throw new ValidationError(
            `La pregunta ${numero} debe tener entre ${MINIMO_OPCIONES} y ${MAXIMO_OPCIONES} opciones`,
            );
        }

        const opciones = p.opciones.map((opcion, posicion) => {
            const o = opcion ?? {};
            if (typeof o.es_correcta !== "boolean") {
                throw new ValidationError(
                `Indica si la opción ${posicion + 1} de la pregunta ${numero} es la correcta`,
                );
            }
            return {
                texto: textoObligatorio(
                    o.texto,
                    `El texto de la opción ${posicion + 1} de la pregunta ${numero}`,
                    300,
                ),
                esCorrecta: o.es_correcta,
            };
        });

        if (opciones.filter((opcion) => opcion.esCorrecta).length !== 1) {
            throw new ValidationError(`Marca una única opción correcta en la pregunta ${numero}`);
        }

        return {
            enunciado: textoObligatorio(p.enunciado, `El enunciado de la pregunta ${numero}`, 500),
            opciones,
        };
    });
}

function validarModulo(datos) {
    const d = datos ?? {};
    return {
        titulo: textoObligatorio(d.titulo, "El título del módulo", 200),
        lecciones: validarLecciones(d.lecciones),
        preguntas: validarPreguntas(d.preguntas),
    };
}

function armarContenido(datos) {
    return datos.modulos.map((modulo) => ({
        id: modulo.id,
        orden: modulo.orden,
        titulo: modulo.titulo,
        lecciones: datos.lecciones
            .filter((leccion) => leccion.modulo_id === modulo.id)
            .map((leccion) => ({
                id: leccion.id,
                titulo: leccion.titulo,
                contenido: leccion.contenido,
            })),
        preguntas: datos.preguntas
            .filter((pregunta) => pregunta.modulo_id === modulo.id)
            .map((pregunta) => ({
                id: pregunta.id,
                enunciado: pregunta.enunciado,
                opciones: datos.opciones
                    .filter((opcion) => opcion.pregunta_id === pregunta.id)
                    .map((opcion) => ({
                        id: opcion.id,
                        texto: opcion.texto,
                        es_correcta: opcion.es_correcta,
                    })),
            })),
    }));
}

function lanzarSiHayError(resultado) {
    switch (resultado) {
        case "no_encontrada":
            throw new NotFoundError("Capacitación no encontrada");
        case "no_encontrado":
            throw new NotFoundError("Módulo no encontrado");
        case "leccion_ajena":
            throw new ValidationError("Alguna lección no pertenece a este módulo");
        default:
    }
}

export async function obtener(capacitacionId) {
    const capacitacion = await capacitacionesRepository.buscarPorId(capacitacionId);
    if (!capacitacion) throw new NotFoundError("Capacitación no encontrada");

    const datos = await contenidoRepository.listarContenido(capacitacionId);
    return {
        capacitacion: {
            id: capacitacion.id,
            titulo: capacitacion.titulo,
            inscritos: capacitacion.inscritos,
        },
        modulos: armarContenido(datos),
    };
}

export async function crearModulo(capacitacionId, datos) {
    const modulo = validarModulo(datos);
    const { resultado, moduloId } = await contenidoRepository.guardarModulo({
        capacitacionId,
        ...modulo,
        generarCodigo: generarCodigoConstancia,
    });
    lanzarSiHayError(resultado);
    return { id: moduloId };
}

export async function actualizarModulo(moduloId, datos) {
    const modulo = validarModulo(datos);
    const { resultado } = await contenidoRepository.guardarModulo({
        moduloId,
        ...modulo,
        generarCodigo: generarCodigoConstancia,
    });
    lanzarSiHayError(resultado);
    return { id: moduloId };
}

export async function eliminarModulo(moduloId) {
    const { resultado } = await contenidoRepository.eliminarModulo({
        moduloId,
        generarCodigo: generarCodigoConstancia,
    });
    lanzarSiHayError(resultado);
}

export async function moverModulo(moduloId, datos) {
    const direccion = datos?.direccion;
    if (direccion !== "arriba" && direccion !== "abajo") {
        throw new ValidationError("La dirección debe ser arriba o abajo");
    }
    const { resultado } = await contenidoRepository.moverModulo({ moduloId, direccion });
    lanzarSiHayError(resultado);
}
