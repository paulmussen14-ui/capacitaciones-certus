import dotenv from "dotenv";


dotenv.config({ path: "../../.env" });

const nodeEnv = process.env.NODE_ENV || "development";


const sessionSecret = process.env.SESSION_SECRET;
    if (!sessionSecret || sessionSecret.length < 16) {
    throw new Error(
        "Falta SESSION_SECRET en el .env o es muy corta (mínimo 16 caracteres).",
    );
    }

    const allowedEmailDomain = (process.env.ALLOWED_EMAIL_DOMAIN || "")
    .trim()
    .toLowerCase()
    .replace(/^@/, "");
    if (!allowedEmailDomain) {
    throw new Error(
        "Falta ALLOWED_EMAIL_DOMAIN en el .env (por ejemplo: certus.edu.pe).",
    );
    }

    // Dirección pública de la web (CORS y enlaces de verificación de constancias)
    const webUrl = (process.env.PUBLIC_WEB_URL || "http://localhost:5173")
    .trim()
    .replace(/\/+$/, "");

    // En producción no se aceptan los valores de ejemplo de .env.example
    if (nodeEnv === "production") {
    const conValorDeEjemplo = [
        ["SESSION_SECRET", sessionSecret],
        ["POSTGRES_PASSWORD", process.env.POSTGRES_PASSWORD],
    ].filter(([, valor]) => !valor || valor.startsWith("cambia_"));

    if (conValorDeEjemplo.length > 0) {
        throw new Error(
        `Configura valores reales en el .env de producción: ${conValorDeEjemplo
            .map(([nombre]) => nombre)
            .join(", ")}.`,
        );
    }
    }

    export const env = {
    nodeEnv,
    webUrl,
    port: Number(process.env.API_PORT) || 3000,
    db: {
        host: process.env.DB_HOST || "localhost",
        port: Number(process.env.POSTGRES_PORT) || 5432,
        user: process.env.POSTGRES_USER,
        password: process.env.POSTGRES_PASSWORD,
        database: process.env.POSTGRES_DB,
    },
    allowedEmailDomain,
    session: {
        secret: sessionSecret,
        hours: Number(process.env.SESSION_HOURS) || 8,
        cookieName: "token",
    },
};