import { useCallback, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Alert from '../../components/Alert/Alert';
import Button from '../../components/Button/Button';
import Modal from '../../components/Modal/Modal';
import Spinner from '../../components/Spinner/Spinner';
import { useLista } from '../../hooks/useLista';
import { useToast } from '../../hooks/useToast';
import {
    actualizarModulo,
    crearModulo,
    eliminarModulo,
    moverModulo,
    obtenerContenido,
} from '../../services/contenido';
import ModuloForm from './ModuloForm';
import './Contenido.css';

const NUEVO = 'nuevo';

export default function Contenido() {
    const { id } = useParams();
    const toast = useToast();
    const cargar = useCallback(async () => {
        const datos = await obtenerContenido(id);
        return [datos];
    }, [id]);
    const { filas, cargando, error, recargar } = useLista(cargar);

    const [editando, setEditando] = useState(null);
    const [aEliminar, setAEliminar] = useState(null);
    const [procesando, setProcesando] = useState(false);

    const datos = filas[0];

    async function guardar(modulo) {
        if (editando === NUEVO) {
            await crearModulo(id, modulo);
            toast.exito('Módulo creado.');
        } else {
            await actualizarModulo(editando.id, modulo);
            toast.exito('Módulo guardado. Se recalculó el avance de los docentes en curso.');
        }
        setEditando(null);
        recargar();
    }

    async function mover(modulo, direccion) {
        try {
            await moverModulo(modulo.id, direccion);
            recargar();
        } catch (err) {
            toast.error(err.message);
        }
    }

    async function eliminar() {
        setProcesando(true);
        try {
            await eliminarModulo(aEliminar.id);
            toast.exito('Módulo eliminado.');
            setAEliminar(null);
            recargar();
        } catch (err) {
            toast.error(err.message);
        } finally {
            setProcesando(false);
        }
    }

    if (error) {
        return (
            <>
                <Link to="/admin/capacitaciones">← Capacitaciones</Link>
                <Alert accion={<Button variant="secondary" size="sm" onClick={recargar}>Reintentar</Button>}>{error}</Alert>
            </>
        );
    }
    if (!datos) return <Spinner texto="Cargando contenido..." />;

    const { capacitacion, modulos } = datos;

    return (
        <>
            <Link to="/admin/capacitaciones">← Capacitaciones</Link>
            <div className="page-header">
                <div>
                    <h1>Contenido: {capacitacion.titulo}</h1>
                    <p className="page-header__sub">
                        Módulos con lecciones y cuestionarios. El progreso de los docentes se calcula a partir de este contenido.
                    </p>
                </div>
                <Button onClick={() => setEditando(NUEVO)}>Nuevo módulo</Button>
            </div>

            {capacitacion.inscritos > 0 && (
                <Alert tono="info">
                    {capacitacion.inscritos} {capacitacion.inscritos === 1 ? 'docente tiene' : 'docentes tienen'} asignada esta
                    capacitación. Al cambiar el contenido se recalcula el avance de quienes aún no la completan.
                </Alert>
            )}

            {modulos.length === 0 ? (
                <p className="cap-vacio">Aún no hay módulos. Crea el primero con «Nuevo módulo».</p>
            ) : (
                <ol className={`modulo-lista${cargando ? ' is-loading' : ''}`}>
                    {modulos.map((m, i) => (
                        <li key={m.id} className="modulo-item">
                            <span>
                                <strong>{m.orden}. {m.titulo}</strong>
                                <br />
                                <small className="text-muted">
                                    {m.lecciones.length} {m.lecciones.length === 1 ? 'lección' : 'lecciones'} ·{' '}
                                    {m.preguntas.length === 0 ? 'sin cuestionario' : `${m.preguntas.length} ${m.preguntas.length === 1 ? 'pregunta' : 'preguntas'}`}
                                </small>
                            </span>
                            <span className="modulo-item__acciones">
                                <Button variant="ghost" size="sm" disabled={i === 0} aria-label={`Subir ${m.titulo}`} onClick={() => mover(m, 'arriba')}>↑</Button>
                                <Button variant="ghost" size="sm" disabled={i === modulos.length - 1} aria-label={`Bajar ${m.titulo}`} onClick={() => mover(m, 'abajo')}>↓</Button>
                                <Button variant="secondary" size="sm" onClick={() => setEditando(m)}>Editar</Button>
                                <Button variant="danger" size="sm" onClick={() => setAEliminar(m)}>Eliminar</Button>
                            </span>
                        </li>
                    ))}
                </ol>
            )}

            <Modal
                abierto={editando !== null}
                titulo={editando === NUEVO ? 'Nuevo módulo' : 'Editar módulo'}
                onCerrar={() => setEditando(null)}
            >
                {editando !== null && (
                    <ModuloForm
                        modulo={editando === NUEVO ? null : editando}
                        onGuardar={guardar}
                        onCancelar={() => setEditando(null)}
                    />
                )}
            </Modal>

            <Modal abierto={aEliminar !== null} titulo="Eliminar módulo" onCerrar={() => !procesando && setAEliminar(null)}>
                {aEliminar && (
                    <>
                        <p>
                            ¿Eliminar el módulo <strong>{aEliminar.titulo}</strong>? Se borran sus lecciones, preguntas y el
                            avance de los docentes en él.
                        </p>
                        <div className="form-actions">
                            <Button variant="secondary" disabled={procesando} onClick={() => setAEliminar(null)}>Cancelar</Button>
                            <Button variant="danger" disabled={procesando} onClick={eliminar}>
                                {procesando ? 'Eliminando...' : 'Eliminar'}
                            </Button>
                        </div>
                    </>
                )}
            </Modal>
        </>
    );
}
