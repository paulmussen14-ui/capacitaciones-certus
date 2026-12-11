-- Migración 002: contenido de curso (lecturas y cuestionarios) y registro de docentes.
-- Es seguro ejecutarla más de una vez y NO borra datos. Úsala en una base que ya tiene datos;
-- en una base nueva basta con database/schema.sql, que ya incluye todo esto.

BEGIN;

-- Registro de docentes: las cuentas existentes quedan 'aprobado'
ALTER TABLE usuarios
  ADD COLUMN IF NOT EXISTS estado_registro VARCHAR(20) NOT NULL DEFAULT 'aprobado'
  CHECK (estado_registro IN ('pendiente', 'aprobado', 'rechazado'));

CREATE TABLE IF NOT EXISTS modulos (
  id              SERIAL PRIMARY KEY,
  capacitacion_id INTEGER NOT NULL REFERENCES capacitaciones(id) ON DELETE CASCADE,
  orden           INTEGER NOT NULL CHECK (orden > 0),
  titulo          VARCHAR(200) NOT NULL,
  creado_en       TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS lecciones (
  id        SERIAL PRIMARY KEY,
  modulo_id INTEGER NOT NULL REFERENCES modulos(id) ON DELETE CASCADE,
  orden     INTEGER NOT NULL CHECK (orden > 0),
  titulo    VARCHAR(200) NOT NULL,
  contenido TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS preguntas (
  id        SERIAL PRIMARY KEY,
  modulo_id INTEGER NOT NULL REFERENCES modulos(id) ON DELETE CASCADE,
  orden     INTEGER NOT NULL CHECK (orden > 0),
  enunciado VARCHAR(500) NOT NULL
);

CREATE TABLE IF NOT EXISTS opciones (
  id          SERIAL PRIMARY KEY,
  pregunta_id INTEGER NOT NULL REFERENCES preguntas(id) ON DELETE CASCADE,
  orden       INTEGER NOT NULL CHECK (orden > 0),
  texto       VARCHAR(300) NOT NULL,
  es_correcta BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS progreso_leccion (
  inscripcion_id INTEGER NOT NULL REFERENCES inscripciones(id) ON DELETE CASCADE,
  leccion_id     INTEGER NOT NULL REFERENCES lecciones(id) ON DELETE CASCADE,
  leida_en       TIMESTAMP NOT NULL DEFAULT NOW(),
  PRIMARY KEY (inscripcion_id, leccion_id)
);

CREATE TABLE IF NOT EXISTS intentos_cuestionario (
  id             SERIAL PRIMARY KEY,
  inscripcion_id INTEGER NOT NULL REFERENCES inscripciones(id) ON DELETE CASCADE,
  modulo_id      INTEGER NOT NULL REFERENCES modulos(id) ON DELETE CASCADE,
  aciertos       INTEGER NOT NULL CHECK (aciertos >= 0),
  total          INTEGER NOT NULL CHECK (total > 0),
  nota           INTEGER NOT NULL CHECK (nota BETWEEN 0 AND 100),
  aprobado       BOOLEAN NOT NULL,
  respuestas     JSONB NOT NULL,
  creado_en      TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_modulos_capacitacion ON modulos(capacitacion_id);
CREATE INDEX IF NOT EXISTS idx_lecciones_modulo ON lecciones(modulo_id);
CREATE INDEX IF NOT EXISTS idx_preguntas_modulo ON preguntas(modulo_id);
CREATE INDEX IF NOT EXISTS idx_opciones_pregunta ON opciones(pregunta_id);
CREATE INDEX IF NOT EXISTS idx_intentos_inscripcion_modulo ON intentos_cuestionario(inscripcion_id, modulo_id);

CREATE UNIQUE INDEX IF NOT EXISTS uq_opciones_una_correcta ON opciones(pregunta_id) WHERE es_correcta;
CREATE UNIQUE INDEX IF NOT EXISTS uq_intentos_un_aprobado ON intentos_cuestionario(inscripcion_id, modulo_id) WHERE aprobado;

COMMIT;
