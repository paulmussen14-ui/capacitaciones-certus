# API Express 5 (ESM). Node 22 LTS: Vite 8 y ESLint 10 (web) exigen Node >= 20.19 / 22.12.
FROM node:22-alpine

WORKDIR /app

# Solo dependencias de producción; capa cacheada mientras no cambie el lockfile
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --chown=node:node src ./src
COPY --chown=node:node scripts ./scripts

# Carpeta de imágenes subidas (se monta como volumen con nombre en docker-compose.yml).
# El volumen hereda este dueño, así el usuario "node" (no root) puede escribir.
RUN mkdir -p /app/uploads/capacitaciones /app/uploads/usuarios \
    && chown -R node:node /app/uploads

USER node

EXPOSE 3000

# Las variables llegan por "environment" del compose (no existe .env dentro de la imagen)
CMD ["npm", "start"]
