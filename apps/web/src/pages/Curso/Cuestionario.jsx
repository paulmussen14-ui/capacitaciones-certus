import { useState } from 'react';
import Alert from '../../components/Alert/Alert';
import Badge from '../../components/Badge/Badge';
import Button from '../../components/Button/Button';

export default function Cuestionario({ modulo, notaMinima, onEnviar }) {
    const c = modulo.cuestionario;
    const [respuestas, setRespuestas] = useState({});
    const [resultado, setResultado] = useState(null);
    const [error, setError] = useState('');
    const [enviando, setEnviando] = useState(false);

    if (c.aprobado) {
        return (
            <section className="cuestionario">
                <h3>Cuestionario <Badge tono="success">Aprobado</Badge></h3>
                <p className="text-muted">Tu mejor nota fue {c.mejor_nota} / 100.</p>
            </section>
        );
    }

    if (c.bloqueado) {
        return (
            <section className="cuestionario">
                <h3>Cuestionario</h3>
                <Alert tono="info">
                    Lee todas las lecciones de este módulo para desbloquear el cuestionario.
                </Alert>
            </section>
        );
    }

    const completo = c.preguntas.every((p) => respuestas[p.id]);
    const correctas = new Map((resultado?.detalle ?? []).map((d) => [d.pregunta_id, d.correcta]));

    async function enviar(evento) {
        evento.preventDefault();
        setError('');
        setEnviando(true);
        try {
            const r = await onEnviar(modulo.id, respuestas);
            setResultado(r);
            if (!r.aprobado) setRespuestas({});
        } catch (err) {
            setError(err.message);
        } finally {
            setEnviando(false);
        }
    }

    return (
        <section className="cuestionario">
            <h3>Cuestionario</h3>
            <p className="text-muted">
                Necesitas al menos {notaMinima} / 100 para aprobar. Puedes intentarlo las veces que necesites.
            </p>

            {resultado && (
                <Alert tono={resultado.aprobado ? 'info' : 'error'}>
                    {resultado.aprobado
                        ? `¡Aprobado! Nota: ${resultado.nota} / 100.`
                        : `Nota: ${resultado.nota} / 100 (${resultado.aciertos} de ${resultado.total} correctas). Repasa las lecciones e inténtalo de nuevo.`}
                </Alert>
            )}
            {error && <Alert>{error}</Alert>}

            <form onSubmit={enviar}>
                {c.preguntas.map((p, indice) => (
                    <fieldset key={p.id} className="pregunta">
                        <legend>
                            {indice + 1}. {p.enunciado}
                            {correctas.has(p.id) && (
                                <span className={`pregunta__estado--${correctas.get(p.id) ? 'ok' : 'mal'}`}>
                                    {correctas.get(p.id) ? ' ✓ Correcta' : ' ✗ Incorrecta'}
                                </span>
                            )}
                        </legend>
                        {p.opciones.map((o) => (
                            <label key={o.id} className="pregunta__opcion">
                                <input
                                    type="radio"
                                    name={`pregunta-${p.id}`}
                                    checked={respuestas[p.id] === o.id}
                                    onChange={() => setRespuestas((a) => ({ ...a, [p.id]: o.id }))}
                                />
                                <span>{o.texto}</span>
                            </label>
                        ))}
                    </fieldset>
                ))}
                <Button type="submit" disabled={!completo || enviando}>
                    {enviando ? 'Enviando...' : 'Enviar respuestas'}
                </Button>
            </form>
        </section>
    );
}
