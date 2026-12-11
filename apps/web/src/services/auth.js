import { apiFetch } from "./api";


export function iniciarSesion(correo, password) {
    return apiFetch("/auth/login", {
        method: "POST",
        body: JSON.stringify({ correo, password }),
    });
}

export function cerrarSesion() {
    return apiFetch("/auth/logout", { method: "POST" });
}

export function obtenerSesion() {
    return apiFetch("/auth/me");
}

// Público: solicitud de cuenta de docente (queda pendiente hasta que un administrador la apruebe)
export function registrarDocente(datos) {
    return apiFetch("/auth/registro", {
        method: "POST",
        body: JSON.stringify(datos),
    });
}
