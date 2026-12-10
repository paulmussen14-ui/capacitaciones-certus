import * as constanciasService from "../services/constancias.service.js";
import { idDesdeParametro } from "../utils/validacion.js";

export async function mias(req, res) {
    const constancias = await constanciasService.listarDe(req.user);
    res.json({ constancias });
}

export async function descargar(req, res) {
    const { archivo, nombre } = await constanciasService.generarPdf(
        idDesdeParametro(req.params.id),
        req.user,
    );
    res.set({
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${nombre}"`,
        "Content-Length": archivo.length,
        "Cache-Control": "private, no-store",
    });
    res.send(archivo);
}

export async function verificar(req, res) {
    const resultado = await constanciasService.verificar(req.params.codigo);
    res.set("Cache-Control", "no-store");
    res.json(resultado);
}
