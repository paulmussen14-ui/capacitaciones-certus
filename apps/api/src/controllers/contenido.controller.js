import * as contenidoService from "../services/contenido.service.js";
import { idDesdeParametro } from "../utils/validacion.js";

export async function obtener(req, res) {
    const contenido = await contenidoService.obtener(idDesdeParametro(req.params.id));
    res.json(contenido);
}

export async function crearModulo(req, res) {
    const modulo = await contenidoService.crearModulo(idDesdeParametro(req.params.id), req.body);
    res.status(201).json({ modulo });
}

export async function actualizarModulo(req, res) {
    const modulo = await contenidoService.actualizarModulo(
        idDesdeParametro(req.params.id),
        req.body,
    );
    res.json({ modulo });
}

export async function eliminarModulo(req, res) {
    await contenidoService.eliminarModulo(idDesdeParametro(req.params.id));
    res.json({ ok: true });
}

export async function moverModulo(req, res) {
    await contenidoService.moverModulo(idDesdeParametro(req.params.id), req.body);
    res.json({ ok: true });
}
