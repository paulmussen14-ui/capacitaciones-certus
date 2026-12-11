import * as reportesService from "../services/reportes.service.js";

export async function resumen(req, res) {
    res.json({ resumen: await reportesService.obtenerResumen(req.query) });
}

export async function cumplimiento(req, res) {
    res.json({ cumplimiento: await reportesService.obtenerCumplimiento(req.query) });
}

export async function exportar(req, res) {
    const { nombre, contenido } = await reportesService.exportarCsv(req.query);
    res.set({
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${nombre}"`,
        "Cache-Control": "no-store",
    });
    res.send(contenido);
}
