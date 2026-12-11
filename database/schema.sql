-- Esquema de la base de datos: Capacitación Docente (CERTUS)
-- ATENCIÓN: los DROP borran los datos. Solo para desarrollo.

DROP TABLE IF EXISTS intentos_cuestionario;
DROP TABLE IF EXISTS progreso_leccion;
DROP TABLE IF EXISTS opciones;
DROP TABLE IF EXISTS preguntas;
DROP TABLE IF EXISTS lecciones;
DROP TABLE IF EXISTS modulos;
DROP TABLE IF EXISTS constancias;
DROP TABLE IF EXISTS inscripciones;
DROP TABLE IF EXISTS capacitaciones;
DROP TABLE IF EXISTS usuarios;

CREATE TABLE usuarios (
  id              SERIAL PRIMARY KEY,
  nombres         VARCHAR(100) NOT NULL,
  apellidos       VARCHAR(100) NOT NULL,
  correo          VARCHAR(150) NOT NULL UNIQUE,
  password_hash   VARCHAR(255) NOT NULL,
  rol             VARCHAR(20)  NOT NULL CHECK (rol IN ('docente', 'administrador')),
  sede            VARCHAR(100),
  programa        VARCHAR(100),
  foto_url        VARCHAR(255),
  activo          BOOLEAN NOT NULL DEFAULT TRUE,
  -- Las cuentas que crea el administrador nacen 'aprobado'; las que se registran solas, 'pendiente'
  estado_registro VARCHAR(20) NOT NULL DEFAULT 'aprobado'
                  CHECK (estado_registro IN ('pendiente', 'aprobado', 'rechazado')),
  creado_en       TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE capacitaciones (
  id             SERIAL PRIMARY KEY,
  titulo         VARCHAR(200) NOT NULL,
  descripcion    TEXT,
  duracion_horas INTEGER NOT NULL CHECK (duracion_horas > 0),
  instructor     VARCHAR(150),
  sede           VARCHAR(100),
  programa       VARCHAR(100),
  fecha_inicio   DATE,
  fecha_fin      DATE,
  imagen_url     VARCHAR(255),
  activa         BOOLEAN NOT NULL DEFAULT TRUE,
  creado_en      TIMESTAMP NOT NULL DEFAULT NOW(),
  CHECK (fecha_fin IS NULL OR fecha_inicio IS NULL OR fecha_fin >= fecha_inicio)
);

CREATE TABLE inscripciones (
  id              SERIAL PRIMARY KEY,
  usuario_id      INTEGER NOT NULL REFERENCES usuarios(id),
  capacitacion_id INTEGER NOT NULL REFERENCES capacitaciones(id),
  estado          VARCHAR(20) NOT NULL DEFAULT 'pendiente'
                  CHECK (estado IN ('pendiente', 'en_curso', 'completada')),
  progreso        INTEGER NOT NULL DEFAULT 0 CHECK (progreso BETWEEN 0 AND 100),
  fecha_limite    DATE,
  asignada_en     TIMESTAMP NOT NULL DEFAULT NOW(),
  completada_en   TIMESTAMP,
  actualizado_en  TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE (usuario_id, capacitacion_id)
);

CREATE TABLE constancias (
  id             SERIAL PRIMARY KEY,
  inscripcion_id INTEGER NOT NULL UNIQUE REFERENCES inscripciones(id),
  codigo         VARCHAR(40) NOT NULL UNIQUE,
  emitida_en     TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Contenido del curso: capacitación -> módulos -> lecciones y cuestionario (preguntas con opciones)
CREATE TABLE modulos (
  id              SERIAL PRIMARY KEY,
  capacitacion_id INTEGER NOT NULL REFERENCES capacitaciones(id) ON DELETE CASCADE,
  orden           INTEGER NOT NULL CHECK (orden > 0),
  titulo          VARCHAR(200) NOT NULL,
  creado_en       TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE lecciones (
  id        SERIAL PRIMARY KEY,
  modulo_id INTEGER NOT NULL REFERENCES modulos(id) ON DELETE CASCADE,
  orden     INTEGER NOT NULL CHECK (orden > 0),
  titulo    VARCHAR(200) NOT NULL,
  contenido TEXT NOT NULL
);

CREATE TABLE preguntas (
  id        SERIAL PRIMARY KEY,
  modulo_id INTEGER NOT NULL REFERENCES modulos(id) ON DELETE CASCADE,
  orden     INTEGER NOT NULL CHECK (orden > 0),
  enunciado VARCHAR(500) NOT NULL
);

CREATE TABLE opciones (
  id          SERIAL PRIMARY KEY,
  pregunta_id INTEGER NOT NULL REFERENCES preguntas(id) ON DELETE CASCADE,
  orden       INTEGER NOT NULL CHECK (orden > 0),
  texto       VARCHAR(300) NOT NULL,
  es_correcta BOOLEAN NOT NULL DEFAULT FALSE
);

-- Qué lecciones leyó cada docente en cada inscripción
CREATE TABLE progreso_leccion (
  inscripcion_id INTEGER NOT NULL REFERENCES inscripciones(id) ON DELETE CASCADE,
  leccion_id     INTEGER NOT NULL REFERENCES lecciones(id) ON DELETE CASCADE,
  leida_en       TIMESTAMP NOT NULL DEFAULT NOW(),
  PRIMARY KEY (inscripcion_id, leccion_id)
);

-- Cada vez que el docente envía un cuestionario queda un intento con su nota
CREATE TABLE intentos_cuestionario (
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

CREATE INDEX idx_inscripciones_usuario ON inscripciones(usuario_id);
CREATE INDEX idx_inscripciones_capacitacion ON inscripciones(capacitacion_id);
CREATE INDEX idx_modulos_capacitacion ON modulos(capacitacion_id);
CREATE INDEX idx_lecciones_modulo ON lecciones(modulo_id);
CREATE INDEX idx_preguntas_modulo ON preguntas(modulo_id);
CREATE INDEX idx_opciones_pregunta ON opciones(pregunta_id);
CREATE INDEX idx_intentos_inscripcion_modulo ON intentos_cuestionario(inscripcion_id, modulo_id);

-- Cada pregunta tiene como máximo una opción correcta
CREATE UNIQUE INDEX uq_opciones_una_correcta ON opciones(pregunta_id) WHERE es_correcta;
-- Un módulo solo se aprueba una vez por inscripción
CREATE UNIQUE INDEX uq_intentos_un_aprobado ON intentos_cuestionario(inscripcion_id, modulo_id) WHERE aprobado;
