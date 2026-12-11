// Excel interpreta como fórmula las celdas que empiezan con estos caracteres.
// Se les antepone una comilla para que se lean como texto (inyección de fórmulas en CSV).
const INICIO_PELIGROSO = /^[=+\-@\t\r]/;

function celda(valor) {
    if (valor === null || valor === undefined) return "";
    let texto = String(valor);
    if (INICIO_PELIGROSO.test(texto)) texto = `'${texto}`;
    // Comillas dobles escapadas y todo entre comillas si hay coma, comilla o salto de línea
    return /[",\r\n]/.test(texto) ? `"${texto.replaceAll('"', '""')}"` : texto;
}

// columnas: [{ titulo, valor: (fila) => dato }]
// Devuelve el texto con BOM UTF-8 al inicio: así Excel muestra bien las tildes y la eñe.
export function aCsv(columnas, filas) {
    const lineas = [
        columnas.map((columna) => celda(columna.titulo)).join(","),
        ...filas.map((fila) => columnas.map((columna) => celda(columna.valor(fila))).join(",")),
    ];
    return `﻿${lineas.join("\r\n")}\r\n`;
}
