import PDFDocument from "pdfkit";
import QRCode from "qrcode";

const AZUL = "#1f3a8a";
const ROSA = "#e11d74";
const TEXTO = "#1f2937";
const GRIS = "#6b7280";
const MARGEN_TEXTO = 80;

const MESES = [
    "enero", "febrero", "marzo", "abril", "mayo", "junio",
    "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

// "2026-12-10" -> "10 de diciembre de 2026"
function fechaLarga(iso) {
    const [anio, mes, dia] = String(iso).split("-").map(Number);
    return `${dia} de ${MESES[mes - 1]} de ${anio}`;
}

// Escribe un texto centrado y devuelve la posición vertical donde termina
function centrado(doc, contenido, y, { fuente = "Helvetica", tamano = 12, color = TEXTO, espaciado = 0 } = {}) {
    doc.font(fuente).fontSize(tamano).fillColor(color);
    doc.text(contenido, MARGEN_TEXTO, y, {
        width: doc.page.width - MARGEN_TEXTO * 2,
        align: "center",
        characterSpacing: espaciado,
    });
    return doc.y;
}

function dibujar(doc, { docente, capacitacion, horas, emitidaEn, codigo, urlVerificacion }, imagenQr) {
    const ancho = doc.page.width;
    const alto = doc.page.height;

    // Marco doble
    doc.rect(25, 25, ancho - 50, alto - 50).lineWidth(3).strokeColor(AZUL).stroke();
    doc.rect(35, 35, ancho - 70, alto - 70).lineWidth(0.8).strokeColor(ROSA).stroke();

    let y = 62;
    y = centrado(doc, "CERTUS", y, { fuente: "Helvetica-Bold", tamano: 16, color: AZUL, espaciado: 4 });
    y = centrado(doc, "Capacitación docente", y + 2, { tamano: 10, color: GRIS });

    y = centrado(doc, "CONSTANCIA", y + 16, { fuente: "Helvetica-Bold", tamano: 40, color: AZUL, espaciado: 6 });

    y = centrado(doc, "Se otorga la presente constancia a", y + 12, { tamano: 13, color: GRIS });
    y = centrado(doc, docente, y + 8, { fuente: "Helvetica-Bold", tamano: 28 });

    // Línea decorativa
    y += 8;
    doc.moveTo(ancho / 2 - 110, y).lineTo(ancho / 2 + 110, y).lineWidth(1.5).strokeColor(ROSA).stroke();

    y = centrado(doc, "por haber completado satisfactoriamente la capacitación", y + 14, { tamano: 13, color: GRIS });
    const tamanoTitulo = capacitacion.length > 70 ? 16 : 20;
    y = centrado(doc, capacitacion, y + 8, { fuente: "Helvetica-Bold", tamano: tamanoTitulo, color: AZUL });

    const unidad = horas === 1 ? "hora académica" : "horas académicas";
    y = centrado(doc, `con una duración de ${horas} ${unidad}`, y + 10, { tamano: 13 });
    centrado(doc, `Emitida el ${fechaLarga(emitidaEn)}`, y + 12, { tamano: 11, color: GRIS });

    // Bloque de verificación: QR a la izquierda, datos a la derecha
    const tamanoQr = 110;
    const yQr = alto - 165;
    doc.image(imagenQr, 70, yQr, { width: tamanoQr, height: tamanoQr });

    const xTexto = 70 + tamanoQr + 18;
    const anchoTexto = ancho - xTexto - 70;
    doc.font("Helvetica-Bold").fontSize(11).fillColor(AZUL)
        .text("Verifica la autenticidad de esta constancia", xTexto, yQr + 8, { width: anchoTexto });
    doc.font("Helvetica").fontSize(9).fillColor(GRIS)
        .text("Escanea el código QR o ingresa el código en:", xTexto, yQr + 28, { width: anchoTexto });
    doc.font("Helvetica").fontSize(9).fillColor(AZUL)
        .text(urlVerificacion.replace(/\/[^/]*$/, ""), xTexto, yQr + 41, { width: anchoTexto });
    doc.font("Helvetica-Bold").fontSize(14).fillColor(TEXTO)
        .text(`Código: ${codigo}`, xTexto, yQr + 64, { width: anchoTexto });

    centrado(doc, "Documento emitido por el sistema de capacitación docente de CERTUS", alto - 54, {
        tamano: 8,
        color: GRIS,
    });
}

// Devuelve el PDF completo en un Buffer (así un error nunca deja una respuesta a medias)
export async function generarPdfConstancia(datos) {
    const imagenQr = await QRCode.toBuffer(datos.urlVerificacion, {
        margin: 1,
        width: 300,
        errorCorrectionLevel: "M",
    });

    return new Promise((resolve, reject) => {
        const doc = new PDFDocument({
            size: "A4",
            layout: "landscape",
            margin: 30,
            info: { Title: `Constancia ${datos.codigo}`, Author: "CERTUS" },
        });
        const partes = [];
        doc.on("data", (parte) => partes.push(parte));
        doc.on("end", () => resolve(Buffer.concat(partes)));
        doc.on("error", reject);

        dibujar(doc, datos, imagenQr);
        doc.end();
    });
}
