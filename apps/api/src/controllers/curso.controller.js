import * as cursoService from "../services/curso.service.js";
import { idDesdeParametro } from "../utils/validacion.js";

export async function obtener(req, res) {
    const curso = await cursoService.obtener(idDesdeParametro(req.params.id), req.user);
    res.json(curso);
}

export async function marcarLeida(req, res) {
    const inscripcion = await cursoService.marcarLeida(
        idDesdeParametro(req.params.id),
        req.user,
        idDesdeParametro(req.params.leccionId),
    );
    res.json({ inscripcion });
}

export async function responderCuestionario(req, res) {
    const resultado = await cursoService.responderCuestionario(
        idDesdeParametro(req.params.id),
        req.user,
        idDesdeParametro(req.params.moduloId),
        req.body,
    );
    res.json(resultado);
}
