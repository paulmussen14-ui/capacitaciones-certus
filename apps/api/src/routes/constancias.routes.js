import { Router } from "express";
import rateLimit from "express-rate-limit";
import * as constanciasController from "../controllers/constancias.controller.js";
import { requireAuth } from "../middlewares/requireAuth.js";
import { requireRole } from "../middlewares/requireRole.js";

const router = Router();

// Pública: cualquiera con el código puede comprobarlo (con límite para evitar adivinar códigos)
const limitarVerificacion = rateLimit({
    windowMs: 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        error: {
            code: "TOO_MANY_REQUESTS",
            message: "Demasiadas consultas. Intenta de nuevo en un minuto.",
        },
    },
});
router.get("/verificar/:codigo", limitarVerificacion, constanciasController.verificar);

// Desde aquí todo exige sesión
router.use(requireAuth);

router.get("/mias", requireRole("docente"), constanciasController.mias);
// Dueño o administrador: el permiso se comprueba en el servicio
router.get("/:id/descargar", constanciasController.descargar);

export default router;
