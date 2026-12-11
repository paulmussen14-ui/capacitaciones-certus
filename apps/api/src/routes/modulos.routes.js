import { Router } from "express";
import * as contenidoController from "../controllers/contenido.controller.js";
import { requireAuth } from "../middlewares/requireAuth.js";
import { requireRole } from "../middlewares/requireRole.js";

const router = Router();

router.use(requireAuth, requireRole("administrador"));

router.put("/:id", contenidoController.actualizarModulo);
router.delete("/:id", contenidoController.eliminarModulo);
router.patch("/:id/mover", contenidoController.moverModulo);

export default router;
