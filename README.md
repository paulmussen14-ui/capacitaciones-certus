# Capacitación Docente – CERTUS

Prototipo de aplicación web responsiva para gestionar las capacitaciones de los docentes de CERTUS: seguimiento del progreso, constancias descargables y reportes para el gestor.

## Tecnologías

Node.js + Express · PostgreSQL · React (Vite) · Docker · GitHub Actions

## Requisitos

Node.js 22 LTS (Vite 8 exige Node 20.19+ o 22.12+), Git y Docker Desktop.

## Cómo ejecutar

Primero (una sola vez): copia las variables de entorno y edítalas (`cp .env.example .env`; en PowerShell: `Copy-Item .env.example .env`).

> Si ya tienes otro PostgreSQL instalado en tu PC usando el puerto 5432, cambia `POSTGRES_PORT=5433` en tu `.env` (no en `.env.example`). Es solo el puerto **publicado en tu PC**: dentro de Docker la API siempre se conecta a `db:5432`.

### Modo desarrollo (solo la base en Docker)

1. Levanta la base de datos: `docker compose up -d db`
2. API: `cd apps/api && npm install && npm run dev`
3. Web: `cd apps/web && npm install && npm run dev`
4. Abre http://localhost:5173

### Modo completo (base + API + web en Docker)

1. Detén la API y la web de desarrollo si las tienes abiertas (la base puede seguir encendida).
2. Levanta todo: `docker compose up --build`
3. Abre http://localhost:8080 (la API queda detrás de Nginx, en `/api`).
4. **Solo la primera vez**, crea los usuarios de prueba (usa `SEED_PASSWORD` de tu `.env`):
   `docker compose exec api npm run seed:usuarios`

Para segundo plano usa `docker compose up -d --build`; para apagar, `docker compose down`.

Notas del modo completo:

- **Base de datos:** en el primer arranque (volumen `db_data` vacío) Postgres ejecuta `database/schema.sql` y `database/seed.sql` solos. Con datos ya existentes **no** se vuelven a correr. `docker compose down` conserva los datos; `docker compose down -v` **los borra** (y también las imágenes subidas).
- **Datos de demostración (opcional):** `docker compose cp database/seed-demo.sql db:/tmp/seed-demo.sql` y luego `docker compose exec db sh -c 'psql -U $POSTGRES_USER -d $POSTGRES_DB -f /tmp/seed-demo.sql'`.
- **Imágenes subidas:** viven en el volumen `uploads` y sobreviven a `--build`.
- **Variables del `.env` que usa el modo completo:** `WEB_PORT` (8080) y `DOCKER_PUBLIC_WEB_URL` (debe coincidir con el puerto: se usa para CORS y para el QR de las constancias). La API fuerza `DB_HOST=db`, `POSTGRES_PORT=5432` y `TRUST_PROXY=1`, así que no importa lo que tengas para el modo desarrollo.
- **`NODE_ENV` en Docker local:** `API_NODE_ENV=development` por defecto, para que la cookie de sesión funcione por `http://localhost` (con `production` la cookie es `Secure` y Safari no la acepta por http; Chrome y Firefox sí). Para un servidor real con HTTPS pon `API_NODE_ENV=production` y secretos reales: la API se niega a arrancar si `SESSION_SECRET` o `POSTGRES_PASSWORD` empiezan por `cambia_`.
- **`TRUST_PROXY`:** con Nginx delante, la API necesita saber que hay 1 proxy para ver la IP real del visitante; así el límite de intentos de login cuenta por IP real y no por la del contenedor. Con `npm run dev` déjala sin definir.

## Contenido de las capacitaciones y registro de docentes

- **Contenido:** el administrador entra a *Capacitaciones → Contenido* y arma módulos con lecciones y un cuestionario de opción múltiple. El docente lee cada lección, la marca como leída y aprueba el cuestionario con **80 o más**; su progreso se calcula solo y al llegar a 100 % se emite la constancia. Ya no hay progreso manual.
- **Registro:** un docente puede pedir su cuenta en `/registro` (correo institucional). Queda *por aprobar* y no puede ingresar hasta que el administrador la apruebe en *Docentes → Por aprobar*.
- **Si ya tenías la base creada** (volumen con datos), aplica la migración **antes** de usar esta versión:
  `docker compose cp database/migrations/002_contenido_cursos.sql db:/tmp/002.sql` y luego `docker compose exec db sh -c 'psql -U $POSTGRES_USER -d $POSTGRES_DB -v ON_ERROR_STOP=1 -f /tmp/002.sql'`. Es repetible y no borra datos.
- Los datos de demostración (`seed-demo.sql`) incluyen contenido para «Seguridad de la información».

## Copias de seguridad

Guarda las copias **fuera del repositorio** (`backup*.sql` está en `.gitignore`). En PowerShell **no uses `>`**: Windows PowerShell 5 guarda en UTF-16 y corrompe el volcado. Haz el volcado dentro del contenedor y cópialo:

```powershell
docker compose exec db sh -c 'pg_dump -U $POSTGRES_USER -d $POSTGRES_DB --clean --if-exists --file=/tmp/backup.sql'
docker compose cp db:/tmp/backup.sql .\backup.sql
docker compose exec db rm /tmp/backup.sql
```

Restaurar (reemplaza las tablas actuales por las de la copia):

```powershell
docker compose cp .\backup.sql db:/tmp/backup.sql
docker compose exec db sh -c 'psql -U $POSTGRES_USER -d $POSTGRES_DB -v ON_ERROR_STOP=1 -f /tmp/backup.sql'
docker compose exec db rm /tmp/backup.sql
```

La base no incluye las imágenes subidas. Para copiarlas (modo completo): `docker compose cp api:/app/uploads .\backup-uploads`.

En Git Bash también sirve el comando clásico: `docker compose exec -T db pg_dump -U capacitaciones capacitaciones_db > backup.sql`.

## Integración continua

[![CI](https://github.com/paulmussen14-ui/capacitaciones-certus/actions/workflows/ci.yml/badge.svg)](https://github.com/paulmussen14-ui/capacitaciones-certus/actions/workflows/ci.yml)

Cada Pull Request y cada push a `develop`/`main` ejecuta GitHub Actions (`.github/workflows/ci.yml`) con **Node 22**: instala y audita la API; instala, pasa `lint` y compila la web; valida `docker-compose.yml` y construye las dos imágenes.

## Capturas

| Pantalla | Vista |
| --- | --- |
| Inicio de sesión | ![Login](docs/capturas/login.png) |
| Catálogo de capacitaciones | ![Capacitaciones](docs/capturas/capacitaciones.png) |
| Docentes | ![Docentes](docs/capturas/docentes.png) |
| Progreso del docente | ![Progreso](docs/capturas/progreso.png) |
| Constancia con QR | ![Constancia](docs/capturas/constancia.png) |
| Reportes y métricas | ![Reportes](docs/capturas/reportes.png) |

## Estructura

- `apps/api`: backend (Express, organizado en rutas, controladores, servicios y repositorios)
- `apps/web`: frontend (React, con estilos separados por componente)
- `database`: scripts SQL
- `docs`: documentación del proyecto

## Normas de trabajo

- Ramas: `main` (estable) → `develop` → `feature/nombre-de-la-tarea`.
- Todo cambio entra por Pull Request.
- Commits con prefijo: `feat:`, `fix:`, `docs:`, `chore:`, `ci:`.
- El archivo `.env` nunca se sube.

## Integrantes

- Jean Paul Moncada Nateros, desarrollo full-stack, DevOps y documentación ([@paulmussen14-ui](https://github.com/paulmussen14-ui))
