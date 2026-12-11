INSERT INTO inscripciones (
    usuario_id,
    capacitacion_id,
    estado,
    progreso,
    completada_en
  )
SELECT u.id,
  c.id,
  v.estado,
  v.progreso,
  CASE
    WHEN v.estado = 'completada' THEN NOW()
  END
FROM (
    VALUES (
        'docente1',
        'Metodologías activas en el aula',
        'completada',
        100
      ),
      (
        'docente1',
        'Uso de la plataforma virtual',
        'completada',
        100
      ),
      (
        'docente1',
        'Evaluación por competencias',
        'en_curso',
        70
      ),
      (
        'docente2',
        'Metodologías activas en el aula',
        'completada',
        100
      ),
      (
        'docente2',
        'Uso de la plataforma virtual',
        'en_curso',
        55
      ),
      (
        'docente2',
        'Seguridad de la información',
        'pendiente',
        0
      ),
      (
        'docente3',
        'Metodologías activas en el aula',
        'en_curso',
        30
      ),
      (
        'docente3',
        'Evaluación por competencias',
        'pendiente',
        0
      )
  ) AS v(prefijo, titulo, estado, progreso)
  JOIN usuarios u ON u.correo LIKE v.prefijo || '@%'
  JOIN capacitaciones c ON c.titulo = v.titulo ON CONFLICT (usuario_id, capacitacion_id) DO NOTHING;

-- Contenido de ejemplo para "Seguridad de la información": 2 módulos con lecturas y cuestionario.
-- Solo se carga si esa capacitación todavía no tiene contenido (se puede correr más de una vez).
-- Requiere haber aplicado antes database/migrations/002_contenido_cursos.sql (o un schema.sql nuevo).
DO $$
DECLARE
  v_cap INTEGER;
  v_mod INTEGER;
  v_preg INTEGER;
BEGIN
  SELECT id INTO v_cap FROM capacitaciones WHERE titulo = 'Seguridad de la información';
  IF v_cap IS NULL OR EXISTS (SELECT 1 FROM modulos WHERE capacitacion_id = v_cap) THEN
    RETURN;
  END IF;

  -- Módulo 1
  INSERT INTO modulos (capacitacion_id, orden, titulo)
  VALUES (v_cap, 1, 'Contraseñas seguras') RETURNING id INTO v_mod;

  INSERT INTO lecciones (modulo_id, orden, titulo, contenido) VALUES
    (v_mod, 1, 'Por qué importan las contraseñas',
     E'Las contraseñas son la primera barrera para proteger las cuentas institucionales, el aula virtual y los datos de los estudiantes.\n\nUna contraseña débil o repetida en varios sitios permite que, si se filtra una sola cuenta, el atacante pruebe esa misma clave en todas las demás.'),
    (v_mod, 2, 'Cómo crear una contraseña fuerte',
     E'Una contraseña fuerte es larga (12 caracteres o más), mezcla letras, números y símbolos, y no contiene datos personales como tu nombre o tu fecha de nacimiento.\n\nUna frase fácil de recordar para ti, pero difícil de adivinar para otros, suele ser mejor que una palabra corta con símbolos. Usa un gestor de contraseñas y activa la verificación en dos pasos cuando esté disponible.');

  INSERT INTO preguntas (modulo_id, orden, enunciado)
  VALUES (v_mod, 1, '¿Cuál de estas contraseñas es la más segura?') RETURNING id INTO v_preg;
  INSERT INTO opciones (pregunta_id, orden, texto, es_correcta) VALUES
    (v_preg, 1, 'certus2026', FALSE),
    (v_preg, 2, 'MiNombre1985', FALSE),
    (v_preg, 3, 'Tres-gatos-leen-en-el-aula-17', TRUE),
    (v_preg, 4, '12345678', FALSE);

  INSERT INTO preguntas (modulo_id, orden, enunciado)
  VALUES (v_mod, 2, '¿Qué conviene hacer con las contraseñas?') RETURNING id INTO v_preg;
  INSERT INTO opciones (pregunta_id, orden, texto, es_correcta) VALUES
    (v_preg, 1, 'Usar la misma en todas las cuentas para no olvidarla', FALSE),
    (v_preg, 2, 'Usar una distinta para cada cuenta y guardarlas en un gestor', TRUE),
    (v_preg, 3, 'Compartirla con un colega de confianza', FALSE);

  -- Módulo 2
  INSERT INTO modulos (capacitacion_id, orden, titulo)
  VALUES (v_cap, 2, 'Correos engañosos (phishing)') RETURNING id INTO v_mod;

  INSERT INTO lecciones (modulo_id, orden, titulo, contenido) VALUES
    (v_mod, 1, 'Qué es el phishing',
     E'El phishing es un engaño por correo, mensaje o llamada en el que alguien se hace pasar por una persona o institución de confianza para que entregues tu clave, abras un archivo malicioso o hagas un pago.\n\nSuele crear urgencia: "tu cuenta será bloqueada hoy" o "confirma tus datos ahora".'),
    (v_mod, 2, 'Cómo reconocerlo y qué hacer',
     E'Antes de hacer clic, revisa el remitente real, la dirección del enlace (pasa el cursor sin pulsar) y si el mensaje pide claves o datos personales. La institución nunca te pedirá tu contraseña por correo.\n\nSi tienes dudas, no abras el enlace ni el adjunto, avisa al área de Soporte TI y elimina el mensaje.');

  INSERT INTO preguntas (modulo_id, orden, enunciado)
  VALUES (v_mod, 1, 'Recibes un correo que dice "Tu cuenta se bloqueará hoy, ingresa tu clave en este enlace". ¿Qué haces?') RETURNING id INTO v_preg;
  INSERT INTO opciones (pregunta_id, orden, texto, es_correcta) VALUES
    (v_preg, 1, 'Ingreso mi clave rápido para evitar el bloqueo', FALSE),
    (v_preg, 2, 'Reenvío el correo a mis compañeros para que también se cuiden', FALSE),
    (v_preg, 3, 'No abro el enlace y aviso a Soporte TI', TRUE);

  INSERT INTO preguntas (modulo_id, orden, enunciado)
  VALUES (v_mod, 2, '¿Cuál es una señal típica de un correo de phishing?') RETURNING id INTO v_preg;
  INSERT INTO opciones (pregunta_id, orden, texto, es_correcta) VALUES
    (v_preg, 1, 'Pide datos o claves con mucha urgencia', TRUE),
    (v_preg, 2, 'Llega desde la dirección que siempre usa tu coordinador', FALSE),
    (v_preg, 3, 'Está escrito con un saludo cordial', FALSE);
END
$$;