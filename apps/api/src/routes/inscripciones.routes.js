import { Router } from "express";
import * as inscripcionesController from "../controllers/inscripciones.controller.js";
import { requireAuth } from "../middlewares/requireAuth.js";
import { requireRole } from "../middlewares/requireRole.js";

const router = Router();

router.use(requireAuth);

// Docente: solo ve y modifica lo suyo ("/mias" va antes que "/:id")
router.get("/mias", requireRole("docente"), inscripcionesController.mias);
router.patch(
    "/:id/progreso",
    requireRole("docente"),
    inscripcionesController.actualizarProgreso,
);

// Administrador: asigna y consulta
router.get("/", requireRole("administrador"), inscripcionesController.listar);
router.post("/", requireRole("administrador"), inscripcionesController.asignar);

export default router;
