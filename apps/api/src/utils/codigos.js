import { randomUUID } from "node:crypto";

// Código difícil de adivinar para la constancia: CERT- + 12 caracteres.
// Debe coincidir con FORMATO_CODIGO de constancias.service.js (verificación pública).
export function generarCodigoConstancia() {
    return `CERT-${randomUUID().replaceAll("-", "").slice(0, 12).toUpperCase()}`;
}
