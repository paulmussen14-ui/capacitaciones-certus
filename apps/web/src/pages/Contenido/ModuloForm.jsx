import { useState } from 'react';
import Alert from '../../components/Alert/Alert';
import Button from '../../components/Button/Button';
import Input from '../../components/Input/Input';

const leccionVacia = () => ({ titulo: '', contenido: '' });
const opcionVacia = (es_correcta = false) => ({ texto: '', es_correcta });
const preguntaVacia = () => ({ enunciado: '', opciones: [opcionVacia(true), opcionVacia()] });

function inicial(modulo) {
    if (!modulo) return { titulo: '', lecciones: [leccionVacia()], preguntas: [] };
    return {
        titulo: modulo.titulo,
        lecciones: modulo.lecciones.map((l) => ({ ...l })),
        preguntas: modulo.preguntas.map((p) => ({
            enunciado: p.enunciado,
            opciones: p.opciones.map((o) => ({ texto: o.texto, es_correcta: o.es_correcta })),
        })),
    };
}

export default function ModuloForm({ modulo, onGuardar, onCancelar }) {
    const [datos, setDatos] = useState(() => inicial(modulo));
    const [error, setError] = useState('');
    const [guardando, setGuardando] = useState(false);

    const cambiarLeccion = (i, campo, valor) =>
        setDatos((d) => ({ ...d, lecciones: d.lecciones.map((l, j) => (j === i ? { ...l, [campo]: valor } : l)) }));
    const cambiarPregunta = (i, cambios) =>
        setDatos((d) => ({ ...d, preguntas: d.preguntas.map((p, j) => (j === i ? { ...p, ...cambios } : p)) }));
    const cambiarOpcion = (i, k, cambios) =>
        cambiarPregunta(i, {
            opciones: datos.preguntas[i].opciones.map((o, m) => (m === k ? { ...o, ...cambios } : o)),
        });
    const marcarCorrecta = (i, k) =>
        cambiarPregunta(i, {
            opciones: datos.preguntas[i].opciones.map((o, m) => ({ ...o, es_correcta: m === k })),
        });
    const quitarOpcion = (i, k) => {
        const opciones = datos.preguntas[i].opciones.filter((_, m) => m !== k);
        // Si se quitó la correcta, la primera pasa a serlo para que siempre haya una
        if (!opciones.some((o) => o.es_correcta)) opciones[0] = { ...opciones[0], es_correcta: true };
        cambiarPregunta(i, { opciones });
    };

    async function enviar(evento) {
        evento.preventDefault();
        setError('');
        setGuardando(true);
        try {
            await onGuardar({
                titulo: datos.titulo.trim(),
                lecciones: datos.lecciones.map((l) => ({
                    ...(l.id ? { id: l.id } : {}),
                    titulo: l.titulo.trim(),
                    contenido: l.contenido.trim(),
                })),
                preguntas: datos.preguntas.map((p) => ({
                    enunciado: p.enunciado.trim(),
                    opciones: p.opciones.map((o) => ({ texto: o.texto.trim(), es_correcta: o.es_correcta })),
                })),
            });
        } catch (err) {
            setError(err.message);
            setGuardando(false);
        }
    }

    return (
        <form onSubmit={enviar} noValidate className="modulo-form">
            {error && <div className="form-error"><Alert>{error}</Alert></div>}

            <Input
                label="Título del módulo"
                value={datos.titulo}
                onChange={(e) => setDatos((d) => ({ ...d, titulo: e.target.value }))}
                required
            />

            <h3>Lecciones</h3>
            {datos.lecciones.map((l, i) => (
                <fieldset key={l.id ?? `n${i}`} className="modulo-form__bloque">
                    <legend>Lección {i + 1}</legend>
                    <Input label="Título" value={l.titulo} onChange={(e) => cambiarLeccion(i, 'titulo', e.target.value)} required />
                    <Input
                        label="Contenido"
                        multiline
                        rows={5}
                        value={l.contenido}
                        onChange={(e) => cambiarLeccion(i, 'contenido', e.target.value)}
                        required
                    />
                    <Button
                        variant="ghost"
                        size="sm"
                        disabled={datos.lecciones.length === 1}
                        onClick={() => setDatos((d) => ({ ...d, lecciones: d.lecciones.filter((_, j) => j !== i) }))}
                    >
                        Quitar lección
                    </Button>
                </fieldset>
            ))}
            <Button variant="secondary" size="sm" onClick={() => setDatos((d) => ({ ...d, lecciones: [...d.lecciones, leccionVacia()] }))}>
                Añadir lección
            </Button>

            <h3>Cuestionario (opcional)</h3>
            <p className="text-muted">Opción múltiple: cada pregunta lleva 2 a 6 opciones y exactamente una correcta.</p>
            {datos.preguntas.map((p, i) => (
                <fieldset key={i} className="modulo-form__bloque">
                    <legend>Pregunta {i + 1}</legend>
                    <Input label="Enunciado" value={p.enunciado} onChange={(e) => cambiarPregunta(i, { enunciado: e.target.value })} required />
                    {p.opciones.map((o, k) => (
                        <div key={k} className="modulo-form__opcion">
                            <input
                                type="radio"
                                name={`correcta-${i}`}
                                checked={o.es_correcta}
                                onChange={() => marcarCorrecta(i, k)}
                                aria-label={`Marcar la opción ${k + 1} como correcta`}
                            />
                            <input
                                className="field__control"
                                value={o.texto}
                                placeholder={`Opción ${k + 1}`}
                                aria-label={`Texto de la opción ${k + 1}`}
                                onChange={(e) => cambiarOpcion(i, k, { texto: e.target.value })}
                            />
                            <Button variant="ghost" size="sm" disabled={p.opciones.length <= 2} onClick={() => quitarOpcion(i, k)}>
                                Quitar
                            </Button>
                        </div>
                    ))}
                    <div className="modulo-form__fila">
                        <Button
                            variant="secondary"
                            size="sm"
                            disabled={p.opciones.length >= 6}
                            onClick={() => cambiarPregunta(i, { opciones: [...p.opciones, opcionVacia()] })}
                        >
                            Añadir opción
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDatos((d) => ({ ...d, preguntas: d.preguntas.filter((_, j) => j !== i) }))}
                        >
                            Quitar pregunta
                        </Button>
                    </div>
                </fieldset>
            ))}
            <Button variant="secondary" size="sm" onClick={() => setDatos((d) => ({ ...d, preguntas: [...d.preguntas, preguntaVacia()] }))}>
                Añadir pregunta
            </Button>

            <div className="form-actions">
                <Button variant="secondary" disabled={guardando} onClick={onCancelar}>Cancelar</Button>
                <Button type="submit" disabled={guardando}>{guardando ? 'Guardando...' : 'Guardar módulo'}</Button>
            </div>
        </form>
    );
}
