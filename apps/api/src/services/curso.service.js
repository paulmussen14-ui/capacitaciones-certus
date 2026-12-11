import { ConflictError, NotFoundError, ValidationError } from "../errors/AppError.js";
import * as cursoRepository from "../repositories/curso.repository.js";
import { generarCodigoConstancia } from "../utils/codigos.js";

// Nota mínima (de 0 a 100) para aprobar el cuestionario de un módulo
export const NOTA_MINIMA = 80;

function armarModulos(datos) {
    const leidas = new Set(datos.leidas);

    return datos.modulos.map((modulo) => {
        const lecciones = datos.lecciones
            .filter((leccion) => leccion.modulo_id === modulo.id)
            .map((leccion) => ({
                id: leccion.id,
                orden: leccion.orden,
                titulo: leccion.titulo,
                contenido: leccion.contenido,
                leida: leidas.has(leccion.id),
            }));
        const todasLeidas = lecciones.every((leccion) => leccion.leida);

        const preguntas = datos.preguntas.filter((pregunta) => pregunta.modulo_id === modulo.id);
        const intento = datos.intentos.find((fila) => fila.modulo_id === modulo.id);
        const aprobado = Boolean(intento?.aprobado);

        let cuestionario = null;
        if (preguntas.length > 0) {
            cuestionario = {
                total: preguntas.length,
                bloqueado: !todasLeidas,
                aprobado,
                intentos: intento?.intentos ?? 0,
                mejor_nota: intento?.mejor_nota ?? null,
                ultima_nota: intento?.ultima_nota ?? null,
                // Las preguntas solo se envían cuando se pueden responder; nunca la opción correcta
                preguntas:
                    todasLeidas && !aprobado
                        ? preguntas.map((pregunta) => ({
                            id: pregunta.id,
                            enunciado: pregunta.enunciado,
                            opciones: datos.opciones
                                .filter((opcion) => opcion.pregunta_id === pregunta.id)
                                .map((opcion) => ({ id: opcion.id, texto: opcion.texto })),
                        }))
                        : [],
            };
        }

        return { id: modulo.id, orden: modulo.orden, titulo: modulo.titulo, lecciones, cuestionario };
    });
}

export async function obtener(id, usuario) {
    // Si la inscripción es de otro docente se responde "no encontrada"
    const inscripcion = await cursoRepository.buscarInscripcion(id, usuario.id);
    if (!inscripcion) throw new NotFoundError("Inscripción no encontrada");

    const datos = await cursoRepository.cargarCurso(inscripcion.capacitacion_id, id);
    return {
        inscripcion,
        nota_minima: NOTA_MINIMA,
        modulos: armarModulos(datos),
    };
}

function lanzarSiHayError(resultado) {
    switch (resultado) {
        case "no_encontrada":
            throw new NotFoundError("Inscripción no encontrada");
        case "ya_completada":
            throw new ConflictError("Esta capacitación ya está completada");
        case "leccion_no_encontrada":
            throw new NotFoundError("Lección no encontrada");
        case "modulo_no_encontrado":
            throw new NotFoundError("Módulo no encontrado");
        case "sin_cuestionario":
            throw new NotFoundError("Este módulo no tiene cuestionario");
        case "lecciones_pendientes":
            throw new ConflictError(
            "Lee todas las lecciones del módulo antes de responder el cuestionario",
            );
        case "ya_aprobado":
            throw new ConflictError("Ya aprobaste el cuestionario de este módulo");
        default:
    }
}

export async function marcarLeida(id, usuario, leccionId) {
    const { resultado, inscripcion } = await cursoRepository.marcarLeccionLeida({
        id,
        usuarioId: usuario.id,
        leccionId,
        generarCodigo: generarCodigoConstancia,
    });
    lanzarSiHayError(resultado);
    return inscripcion;
}

// Devuelve la función que corrige las respuestas del docente contra las opciones correctas
function corregir(respuestas) {
    return (filas) => {
        if (typeof respuestas !== "object" || respuestas === null || Array.isArray(respuestas)) {
            throw new ValidationError("Responde todas las preguntas del cuestionario");
        }

        // pregunta -> (opción -> es correcta), en el orden de las preguntas
        const preguntas = new Map();
        for (const fila of filas) {
            if (!preguntas.has(fila.pregunta_id)) preguntas.set(fila.pregunta_id, new Map());
            preguntas.get(fila.pregunta_id).set(fila.opcion_id, fila.es_correcta);
        }

        let aciertos = 0;
        const detalle = [];
        const elegidas = {};
        for (const [preguntaId, opciones] of preguntas) {
            const crudo = respuestas[preguntaId];
            const opcionId =
                typeof crudo === "string" && crudo.trim() !== "" ? Number(crudo) : crudo;
            if (!Number.isInteger(opcionId) || !opciones.has(opcionId)) {
                throw new ValidationError("Responde todas las preguntas del cuestionario");
            }
            const correcta = opciones.get(opcionId);
            if (correcta) aciertos += 1;
            elegidas[preguntaId] = opcionId;
            detalle.push({ pregunta_id: preguntaId, correcta });
        }

        const total = preguntas.size;
        // floor: nunca se muestra un 80 que en realidad no alcanzó para aprobar
        const nota = Math.floor((100 * aciertos) / total);
        return {
            aciertos,
            total,
            nota,
            aprobado: nota >= NOTA_MINIMA,
            detalle,
            respuestas: elegidas,
        };
    };
}

export async function responderCuestionario(id, usuario, moduloId, datos) {
    const { resultado, calificacion, inscripcion } = await cursoRepository.registrarIntento({
        id,
        usuarioId: usuario.id,
        moduloId,
        calificar: corregir(datos?.respuestas),
        generarCodigo: generarCodigoConstancia,
    });
    lanzarSiHayError(resultado);

    return {
        resultado: {
            aciertos: calificacion.aciertos,
            total: calificacion.total,
            nota: calificacion.nota,
            aprobado: calificacion.aprobado,
            nota_minima: NOTA_MINIMA,
            // Qué preguntas falló, sin revelar cuál era la opción correcta
            detalle: calificacion.detalle,
        },
        inscripcion,
    };
}
