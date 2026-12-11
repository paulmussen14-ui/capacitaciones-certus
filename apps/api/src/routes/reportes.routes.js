import { Router } from "express";
import * as reportesController from "../controllers/reportes.controller.js";
import { requireAuth } from "../middlewares/requireAuth.js";
import { requireRole } from "../middlewares/requireRole.js";

const router = Router();

// Todo el módulo es solo para el administrador
router.use(requireAuth, requireRole("administrador"));

router.get("/resumen", reportesController.resumen);
router.get("/cumplimiento", reportesController.cumplimiento);
router.get("/cumplimiento/exportar", reportesController.exportar);

export default router;
