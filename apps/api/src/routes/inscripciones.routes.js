import { Router } from "express";
import * as cursoController from "../controllers/curso.controller.js";
import * as inscripcionesController from "../controllers/inscripciones.controller.js";
import { requireAuth } from "../middlewares/requireAuth.js";
import { requireRole } from "../middlewares/requireRole.js";

const router = Router();

router.use(requireAuth);

// Docente: solo ve y modifica lo suyo ("/mias" va antes que "/:id")
router.get("/mias", requireRole("docente"), inscripcionesController.mias);

// El progreso ya no se escribe a mano: sale de leer las lecciones y aprobar los cuestionarios
router.get("/:id/curso", requireRole("docente"), cursoController.obtener);
router.post(
    "/:id/lecciones/:leccionId/leida",
    requireRole("docente"),
    cursoController.marcarLeida,
);
router.post(
    "/:id/modulos/:moduloId/cuestionario",
    requireRole("docente"),
    cursoController.responderCuestionario,
);

// Administrador: asigna y consulta
router.get("/", requireRole("administrador"), inscripcionesController.listar);
router.post("/", requireRole("administrador"), inscripcionesController.asignar);

export default router;
