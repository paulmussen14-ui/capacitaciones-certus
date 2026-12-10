import { useState } from 'react';
import Alert from '../../components/Alert/Alert';
import Button from '../../components/Button/Button';
import Modal from '../../components/Modal/Modal';
import Spinner from '../../components/Spinner/Spinner';
import { useLista } from '../../hooks/useLista';
import { useToast } from '../../hooks/useToast';
import { descargarConstancia } from '../../services/constancias';
import { actualizarProgreso, listarMisInscripciones } from '../../services/inscripciones';
import InscripcionCard from './InscripcionCard';
import ProgresoForm from './ProgresoForm';
import ResumenDocente from './ResumenDocente';
// Reutiliza la rejilla y las tarjetas del catálogo
import '../Capacitaciones/Capacitaciones.css';
import './MisCapacitaciones.css';

const FILTROS = [
    { valor: 'todas', texto: 'Todas' },
    { valor: 'pendiente', texto: 'Pendientes' },
    { valor: 'en_curso', texto: 'En curso' },
    { valor: 'completada', texto: 'Completadas' },
];

export default function MisCapacitaciones() {
    const toast = useToast();
    const { filas, cargando, error, recargar } = useLista(listarMisInscripciones);

    const [filtro, setFiltro] = useState('todas');
    const [editando, setEditando] = useState(null);

    const totales = {
        todas: filas.length,
        pendiente: filas.filter((fila) => fila.estado === 'pendiente').length,
        en_curso: filas.filter((fila) => fila.estado === 'en_curso').length,
        completada: filas.filter((fila) => fila.estado === 'completada').length,
    };
    const visibles = filas.filter((fila) => filtro === 'todas' || fila.estado === filtro);

    async function guardar(progreso) {
        const actualizada = await actualizarProgreso(editando.id, progreso);
        toast.exito(
            actualizada.estado === 'completada'
                ? '¡Capacitación completada! Se emitió tu constancia.'
                : 'Progreso actualizado.',
        );
        setEditando(null);
        recargar();
    }

    async function descargar(inscripcion) {
        try {
            await descargarConstancia(inscripcion.constancia_id);
            toast.exito('Constancia descargada.');
        } catch (err) {
            toast.error(err.message);
        }
    }

    const mensajeVacio =
        filas.length === 0
            ? 'Aún no tienes capacitaciones asignadas. Cuando el administrador te asigne una, aparecerá aquí.'
            : 'No hay capacitaciones con ese estado.';

    return (
        <>
            <div className="page-header">
                <div>
                    <h1>Mis capacitaciones</h1>
                    <p className="page-header__sub">
                        Revisa tus capacitaciones asignadas y actualiza tu avance.
                    </p>
                </div>
            </div>

            {!error && filas.length > 0 && (
                <>
                    <ResumenDocente inscripciones={filas} onActualizar={setEditando} />
                    <h2 className="resumen__subtitulo">Todas tus capacitaciones</h2>
                </>
            )}

            <div className="toolbar">
                <div className="filtros" role="group" aria-label="Filtrar por estado">
                    {FILTROS.map((f) => (
                        <button
                            key={f.valor}
                            type="button"
                            className={`filtros__boton${filtro === f.valor ? ' filtros__boton--activo' : ''}`}
                            aria-pressed={filtro === f.valor}
                            onClick={() => setFiltro(f.valor)}
                        >
                            {f.texto}
                            {!error && !cargando && <span className="filtros__conteo">{totales[f.valor]}</span>}
                        </button>
                    ))}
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
                <Spinner texto="Cargando tus capacitaciones..." />
            ) : visibles.length === 0 ? (
                <p className="cap-vacio">{mensajeVacio}</p>
            ) : (
                <div className={`cap-grid${cargando ? ' is-loading' : ''}`} aria-busy={cargando}>
                    {visibles.map((fila) => (
                        <InscripcionCard
                            key={fila.id}
                            inscripcion={fila}
                            onActualizar={setEditando}
                            onDescargar={descargar}
                        />
                    ))}
                </div>
            )}

            <Modal
                abierto={editando !== null}
                titulo="Actualizar progreso"
                onCerrar={() => setEditando(null)}
            >
                {editando && (
                    <ProgresoForm
                        inscripcion={editando}
                        onGuardar={guardar}
                        onCancelar={() => setEditando(null)}
                    />
                )}
            </Modal>
        </>
    );
}
