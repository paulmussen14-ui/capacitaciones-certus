# Modelo de datos

Base de datos PostgreSQL del sistema de Capacitación Docente (CERTUS). El esquema completo está en `database/schema.sql` y los datos de ejemplo en `database/seed.sql`.

## Diagrama entidad-relación

![Diagrama entidad-relación](modelo-datos.png)

```mermaid
erDiagram
    usuarios ||--o{ inscripciones : "tiene"
    capacitaciones ||--o{ inscripciones : "se asigna en"
    inscripciones ||--o| constancias : "genera"

    usuarios {
        int id PK
        varchar nombres
        varchar apellidos
        varchar correo UK
        varchar password_hash
        varchar rol
        varchar sede
        varchar programa
        boolean activo
        timestamp creado_en
    }
    capacitaciones {
        int id PK
        varchar titulo
        text descripcion
        int duracion_horas
        varchar instructor
        varchar sede
        varchar programa
        date fecha_inicio
        date fecha_fin
        boolean activa
        timestamp creado_en
    }
    inscripciones {
        int id PK
        int usuario_id FK
        int capacitacion_id FK
        varchar estado
        int progreso
        date fecha_limite
        timestamp asignada_en
        timestamp completada_en
        timestamp actualizado_en
    }
    constancias {
        int id PK
        int inscripcion_id FK
        varchar codigo UK
        timestamp emitida_en
    }
```

## Tablas

| Tabla            | Para qué sirve                                                                                                               |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `usuarios`       | Docentes y administradores (gestores), diferenciados por la columna `rol`.                                                   |
| `capacitaciones` | Catálogo de capacitaciones con duración, instructor, sede, programa y fechas.                                                |
| `inscripciones`  | Qué docente tiene asignada qué capacitación, con su estado (`pendiente`, `en_curso`, `completada`) y su progreso de 0 a 100. |
| `constancias`    | Una constancia por inscripción completada, con un código único para verificarla.                                             |
| `modulos`        | Módulos ordenados de una capacitación (su contenido).                                                                        |
| `lecciones`      | Lecciones de texto de cada módulo.                                                                                           |
| `preguntas`      | Preguntas de opción múltiple del cuestionario de un módulo.                                                                  |
| `opciones`       | Opciones de cada pregunta; exactamente una es correcta.                                                                      |
| `progreso_leccion` | Qué lecciones leyó cada inscripción (clave `inscripcion_id + leccion_id`).                                                 |
| `intentos_cuestionario` | Cada intento de un docente en un cuestionario: nota 0–100, si aprobó y sus respuestas.                                |

`usuarios.estado_registro` (`pendiente`, `aprobado`, `rechazado`) indica si la cuenta fue aprobada por un administrador cuando el docente se registró solo.

## Reglas que protege la base de datos

| Restricción                            | Regla de negocio                                               |
| -------------------------------------- | -------------------------------------------------------------- |
| `usuarios.correo UNIQUE`               | No hay dos cuentas con el mismo correo.                        |
| `CHECK (rol IN ...)`                   | Solo existen los roles docente y administrador.                |
| `CHECK (estado IN ...)`                | Solo hay tres estados: pendiente, en curso y completada.       |
| `UNIQUE (usuario_id, capacitacion_id)` | No se asigna dos veces la misma capacitación al mismo docente. |
| `constancias.inscripcion_id UNIQUE`    | La constancia se genera una sola vez por inscripción.          |
| `usuarios.activo`                      | Los usuarios se desactivan, no se eliminan.                    |
| `CHECK (estado_registro IN ...)`       | Una cuenta está pendiente, aprobada o rechazada.               |
| `uq_opciones_una_correcta` (parcial)   | Cada pregunta tiene una sola opción correcta.                  |
| `uq_intentos_un_aprobado` (parcial)    | Un cuestionario aprobado no se vuelve a responder.             |
| `ON DELETE CASCADE` en el contenido    | Al borrar un módulo se borran sus lecciones, preguntas y avance. |

## Progreso automático

El progreso ya no se escribe a mano. Una capacitación con contenido tiene `unidades = lecciones + módulos con cuestionario`; el docente suma una unidad por cada lección leída y por cada cuestionario aprobado (nota mínima 80). `progreso = 100 · hechas / unidades` (100 solo si están todas, entre 1 y 99 si hay avance). Al llegar a 100 la inscripción pasa a `completada` y se emite la constancia en la misma transacción.

## Recrear la base en 2 comandos

Con Docker encendido (`docker compose up -d`), desde la raíz del proyecto.

Git Bash:

```bash
docker compose exec -T db psql -U capacitaciones -d capacitaciones_db < database/schema.sql
docker compose exec -T db psql -U capacitaciones -d capacitaciones_db < database/seed.sql
```

PowerShell:

```powershell
Get-Content database\schema.sql -Raw | docker compose exec -T db psql -U capacitaciones -d capacitaciones_db
Get-Content database\seed.sql -Raw | docker compose exec -T db psql -U capacitaciones -d capacitaciones_db
```

Si cambiaste el usuario o la base en tu `.env`, usa esos nombres.

> Los `DROP` del esquema borran los datos existentes. Úsalo solo en desarrollo.
