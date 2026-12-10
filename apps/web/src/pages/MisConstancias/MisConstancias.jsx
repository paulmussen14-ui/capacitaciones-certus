import { useState } from 'react';
import { Link } from 'react-router-dom';
import Alert from '../../components/Alert/Alert';
import Button from '../../components/Button/Button';
import Spinner from '../../components/Spinner/Spinner';
import { useLista } from '../../hooks/useLista';
import { useToast } from '../../hooks/useToast';
import { descargarConstancia, listarMisConstancias } from '../../services/constancias';
import { formatearFecha } from '../../utils/formato';
// Reutiliza el estilo del mensaje "sin datos" del catálogo
import '../Capacitaciones/Capacitaciones.css';
import './MisConstancias.css';

export default function MisConstancias() {
    const toast = useToast();
    const { filas, cargando, error, recargar } = useLista(listarMisConstancias);
    const [descargando, setDescargando] = useState(null);

    async function descargar(constancia) {
        setDescargando(constancia.id);
        try {
            await descargarConstancia(constancia.id);
            toast.exito('Constancia descargada.');
        } catch (err) {
            toast.error(err.message);
        } finally {
            setDescargando(null);
        }
    }

    return (
        <>
            <div className="page-header">
                <div>
                    <h1>Mis constancias</h1>
                    <p className="page-header__sub">
                        Descarga el PDF de cada capacitación que completaste. Lleva un código QR para verificarlo.
                    </p>
                </div>
            </div>

            {error ? (
                <Alert
                    accion={
                        <Button variant="secondary" size="sm" onClick={recargar}>
                            Reintentar
                        </Button>
                    }
                >
                    {error}
                </Alert>
            ) : cargando && filas.length === 0 ? (
                <Spinner texto="Cargando tus constancias..." />
            ) : filas.length === 0 ? (
                <p className="cap-vacio">
                    Todavía no tienes constancias. Se emiten solas cuando llegas a 100 % en una capacitación.{' '}
                    <Link to="/docente">Ver mis capacitaciones</Link>
                </p>
            ) : (
                <ul className={`const-lista${cargando ? ' is-loading' : ''}`}>
                    {filas.map((c) => (
                        <li key={c.id} className="const-item">
                            <span className="const-item__sello" aria-hidden="true">✓</span>
                            <div className="const-item__cuerpo">
                                <h2 className="const-item__titulo">{c.titulo}</h2>
                                <p className="const-item__meta">
                                    {c.duracion_horas} h · Emitida el {formatearFecha(c.emitida_en)}
                                </p>
                                <p className="const-item__codigo">
                                    Código: <code>{c.codigo}</code>
                                </p>
                            </div>
                            <div className="const-item__acciones">
                                <Button
                                    size="sm"
                                    disabled={descargando === c.id}
                                    aria-label={`Descargar constancia de ${c.titulo}`}
                                    onClick={() => descargar(c)}
                                >
                                    {descargando === c.id ? 'Descargando...' : 'Descargar PDF'}
                                </Button>
                                <Link
                                    className="const-item__enlace"
                                    to={`/verificar/${c.codigo}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    Ver verificación
                                </Link>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </>
    );
}
