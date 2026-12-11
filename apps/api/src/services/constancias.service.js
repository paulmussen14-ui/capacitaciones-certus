import { ForbiddenError, NotFoundError } from "../errors/AppError.js";
import * as constanciasRepository from "../repositories/constancias.repository.js";
import { generarPdfConstancia } from "./constanciaPdf.js";

// Mismo formato que genera inscripciones.service.js: CERT- + 12 caracteres
const FORMATO_CODIGO = /^CERT-[A-Z0-9]{12}$/;

function nombreCompleto(fila) {
    return `${fila.nombres} ${fila.apellidos}`;
}

// El QR y el enlace apuntan a la página pública de verificación de la web
function urlBaseWeb() {
    const base = process.env.PUBLIC_WEB_URL || "http://localhost:5173";
    return base.replace(/\/+$/, "");
}

export function listarDe(usuario) {
    return constanciasRepository.listarDeUsuario(usuario.id);
}

export async function generarPdf(id, usuario) {
    const constancia = await constanciasRepository.buscarPorId(id);
    if (!constancia) throw new NotFoundError("Constancia no encontrada");

    // Solo el dueño o un administrador pueden descargarla
    const esDueno = constancia.usuario_id === usuario.id;
    if (!esDueno && usuario.rol !== "administrador") {
        throw new ForbiddenError("No tienes permiso para descargar esta constancia");
    }
    if (constancia.estado !== "completada") {
        throw new ForbiddenError("La capacitación aún no está completada");
    }

    const archivo = await generarPdfConstancia({
        docente: nombreCompleto(constancia),
        capacitacion: constancia.titulo,
        horas: constancia.duracion_horas,
        emitidaEn: constancia.emitida_en,
        codigo: constancia.codigo,
        urlVerificacion: `${urlBaseWeb()}/verificar/${constancia.codigo}`,
    });
    return { archivo, nombre: `constancia-${constancia.codigo}.pdf` };
}

// Pública: devuelve solo lo necesario (nombre, capacitación, horas y fecha)
export async function verificar(codigoCrudo) {
    const codigo = typeof codigoCrudo === "string" ? codigoCrudo.trim().toUpperCase() : "";
    if (!FORMATO_CODIGO.test(codigo)) return { valida: false };

    const constancia = await constanciasRepository.buscarPorCodigo(codigo);
    if (!constancia || constancia.estado !== "completada") return { valida: false };

    return {
        valida: true,
        constancia: {
            codigo: constancia.codigo,
            docente: nombreCompleto(constancia),
            capacitacion: constancia.titulo,
            duracion_horas: constancia.duracion_horas,
            emitida_en: constancia.emitida_en,
        },
    };
}
