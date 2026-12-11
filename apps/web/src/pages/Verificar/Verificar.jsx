import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Alert from '../../components/Alert/Alert';
import Button from '../../components/Button/Button';
import Input from '../../components/Input/Input';
import Spinner from '../../components/Spinner/Spinner';
import { verificarConstancia } from '../../services/constancias';
import { formatearFecha } from '../../utils/formato';
import './Verificar.css';

// Página pública: no usa menú ni sesión (el QR de la constancia llega aquí)
export default function Verificar() {
    const { codigo: codigoUrl = '' } = useParams();
    const [texto, setTexto] = useState(codigoUrl);
    const [codigoConsulta, setCodigoConsulta] = useState(codigoUrl.trim().toUpperCase());
    const [respuesta, setRespuesta] = useState(null);

    useEffect(() => {
        if (!codigoConsulta) return undefined;
        let cancelado = false;

        verificarConstancia(codigoConsulta)
            .then((datos) => {
                if (!cancelado) setRespuesta({ consultado: codigoConsulta, ...datos });
            })
            .catch((err) => {
                if (!cancelado) setRespuesta({ consultado: codigoConsulta, error: err.message });
            });

        return () => {
            cancelado = true;
        };
    }, [codigoConsulta]);

    // Mientras la respuesta guardada no sea la del código consultado, se está verificando
    const cargando = Boolean(codigoConsulta) && respuesta?.consultado !== codigoConsulta;

    function enviar(evento) {
        evento.preventDefault();
        setCodigoConsulta(texto.trim().toUpperCase());
    }

    return (
        <main className="container verificar">
            <p className="verificar__marca">CERTUS · Capacitación docente</p>
            <h1>Verificar constancia</h1>
            <p className="text-muted">
                Escribe el código que aparece en la constancia (empieza con CERT-) o escanea su código QR.
            </p>

            <form className="verificar__form" onSubmit={enviar} noValidate>
                <Input
                    label="Código de la constancia"
                    value={texto}
                    onChange={(evento) => setTexto(evento.target.value)}
                    placeholder="CERT-XXXXXXXXXXXX"
                />
                <Button type="submit" disabled={cargando || texto.trim() === ''}>
                    {cargando ? 'Verificando...' : 'Verificar'}
                </Button>
            </form>

            <div className="verificar__resultado" aria-live="polite">
                {cargando && <Spinner texto="Verificando..." />}

                {!cargando && respuesta?.error && <Alert>{respuesta.error}</Alert>}

                {!cargando && respuesta?.valida === false && (
                    <Alert>
                        Constancia no válida. No encontramos ninguna constancia con el código{' '}
                        <strong>{respuesta.consultado}</strong>. Revisa que esté escrito igual que en el PDF.
                    </Alert>
                )}

                {!cargando && respuesta?.valida && (
                    <article className="verificar__ok">
                        <p className="verificar__sello">✓ Constancia auténtica</p>
                        <dl className="verificar__datos">
                            <div><dt>Docente</dt><dd>{respuesta.constancia.docente}</dd></div>
                            <div><dt>Capacitación</dt><dd>{respuesta.constancia.capacitacion}</dd></div>
                            <div><dt>Duración</dt><dd>{respuesta.constancia.duracion_horas} h</dd></div>
                            <div><dt>Fecha de emisión</dt><dd>{formatearFecha(respuesta.constancia.emitida_en)}</dd></div>
                            <div><dt>Código</dt><dd>{respuesta.constancia.codigo}</dd></div>
                        </dl>
                    </article>
                )}
            </div>

            <p className="verificar__pie">
                <Link to="/login">Ir al inicio de sesión</Link>
            </p>
        </main>
    );
}
