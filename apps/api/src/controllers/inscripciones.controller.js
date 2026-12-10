import * as inscripcionesService from "../services/inscripciones.service.js";
import { idDesdeParametro } from "../utils/validacion.js";

export async function listar(req, res) {
    const inscripciones = await inscripcionesService.listar(req.query);
    res.json({ inscripciones });
}

export async function mias(req, res) {
    const inscripciones = await inscripcionesService.listarDe(req.user);
    res.json({ inscripciones });
}

export async function asignar(req, res) {
    const resultado = await inscripcionesService.asignar(req.body);
    res.status(201).json(resultado);
}

export async function actualizarProgreso(req, res) {
    const inscripcion = await inscripcionesService.actualizarProgreso(
        idDesdeParametro(req.params.id),
        req.user,
        req.body,
    );
    res.json({ inscripcion });
}
