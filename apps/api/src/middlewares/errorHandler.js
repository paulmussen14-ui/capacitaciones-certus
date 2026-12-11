import { AppError } from "../errors/AppError.js";
import { env } from "../config/env.js";

export function notFound(req, res, next) {
    res.status(404).json({
        error: {
        code: "NOT_FOUND",
        message: `Ruta no encontrada: ${req.method} ${req.originalUrl}`,
        },
    });
}

export function errorHandler(err, req, res, next) {

    if (err?.type === "entity.parse.failed") {
        return res.status(400).json({
        error: {
            code: "VALIDATION_ERROR",
            message: "El cuerpo de la petición no es un JSON válido",
        },
        });
    }

    if (err?.type === "entity.too.large") {
        return res.status(413).json({
        error: {
            code: "PAYLOAD_TOO_LARGE",
            message: "La petición es demasiado grande",
        },
        });
    }

    // Otros fallos de lectura de la petición (codificación no soportada, etc.)
    if (err?.expose === true && err.status >= 400 && err.status < 500) {
        return res.status(err.status).json({
        error: {
            code: "BAD_REQUEST",
            message: "No se pudo procesar la petición",
        },
        });
    }

    const isKnown = err instanceof AppError;
    const statusCode = isKnown ? err.statusCode : 500;


    if (!isKnown) console.error(err);

    res.status(statusCode).json({
        error: {
        code: isKnown ? err.code : "INTERNAL_ERROR",
        message: isKnown ? err.message : "Ocurrió un error interno",
        ...(env.nodeEnv === "development" && !isKnown && { detail: err.message }),
        },
    });
}