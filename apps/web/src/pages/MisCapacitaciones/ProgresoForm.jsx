import { useState } from 'react';
import Alert from '../../components/Alert/Alert';
import BarraProgreso from '../../components/BarraProgreso/BarraProgreso';
import Button from '../../components/Button/Button';
import Input from '../../components/Input/Input';

export default function ProgresoForm({ inscripcion, onGuardar, onCancelar }) {
    const [valor, setValor] = useState(String(inscripcion.progreso));
    const [error, setError] = useState('');
    const [guardando, setGuardando] = useState(false);

    const numero = valor.trim() === '' ? NaN : Number(valor);
    const valido = Number.isInteger(numero) && numero >= 0 && numero <= 100;
    const completara = valido && numero === 100;

    async function enviar(evento) {
        evento.preventDefault();
        if (!valido) {
            setError('El progreso debe ser un número entero entre 0 y 100.');
            return;
        }
        setError('');
        setGuardando(true);
        try {
            await onGuardar(numero);
        } catch (err) {
            setError(err.message);
            setGuardando(false);
        }
    }

    return (
        <form onSubmit={enviar} noValidate>
            {error && (
                <div className="form-error">
                    <Alert>{error}</Alert>
                </div>
            )}

            <p>
                <strong>{inscripcion.titulo}</strong>
            </p>

            <Input
                label="Progreso (%)"
                type="number"
                min="0"
                max="100"
                step="1"
                inputMode="numeric"
                value={valor}
                onChange={(evento) => setValor(evento.target.value)}
                hint="Escribe un número entre 0 y 100."
                required
            />

            <div className="insc-progreso insc-progreso--form">
                <BarraProgreso valor={valido ? numero : inscripcion.progreso} />
                <span className="insc-progreso__valor">{valido ? numero : inscripcion.progreso}%</span>
            </div>

            {completara && (
                <Alert tono="info">
                    Al guardar con 100 % la capacitación se marcará como completada y se emitirá tu
                    constancia. Después ya no podrás cambiar el progreso.
                </Alert>
            )}

            <div className="form-actions">
                <Button variant="secondary" disabled={guardando} onClick={onCancelar}>
                    Cancelar
                </Button>
                <Button type="submit" disabled={guardando || !valido}>
                    {guardando ? 'Guardando...' : 'Guardar'}
                </Button>
            </div>
        </form>
    );
}
