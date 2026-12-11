import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import routes from "./routes/index.js";
import { notFound, errorHandler } from "./middlewares/errorHandler.js";
import { DIR_UPLOADS } from "./utils/imagenes.js";
import { env } from "./config/env.js";

const app = express();

// Detrás de Nginx (Docker) la IP de conexión es la del contenedor del proxy.
// TRUST_PROXY indica cuántos proxies de confianza hay delante (por ejemplo 1) para que
// req.ip sea la del visitante y el límite de intentos de login cuente por persona.
// Sin la variable (modo desarrollo con npm run dev) no se confía en ninguna cabecera.
const confiarEnProxy = process.env.TRUST_PROXY?.trim();
if (confiarEnProxy) {
    const valor = /^\d+$/.test(confiarEnProxy)
        ? Number(confiarEnProxy)
        : confiarEnProxy === "true"
            ? true
            : confiarEnProxy === "false"
                ? false
                : confiarEnProxy; // lista de subredes, por ejemplo "loopback, uniquelocal"
    app.set("trust proxy", valor);
}

app.use(helmet());
app.use(cors({ origin: env.webUrl, credentials: true }));
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());

// Imágenes subidas (nombres aleatorios, no se pueden listar)
app.use("/api/uploads", express.static(DIR_UPLOADS, { index: false, maxAge: "1d" }));

app.use("/api", routes);

app.use(notFound);
app.use(errorHandler);

export default app;