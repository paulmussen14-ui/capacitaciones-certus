import { useState } from 'react';
import Alert from '../../components/Alert/Alert';
import Avatar from '../../components/Avatar/Avatar';
import Badge from '../../components/Badge/Badge';
import Button from '../../components/Button/Button';
import Input from '../../components/Input/Input';
import Modal from '../../components/Modal/Modal';
import Select from '../../components/Select/Select';
import Spinner from '../../components/Spinner/Spinner';
import { useLista } from '../../hooks/useLista';
import { useToast } from '../../hooks/useToast';
import { listarCapacitaciones } from '../../services/capacitaciones';
import { asignarCapacitacion, listarInscripciones } from '../../services/inscripciones';
import { listarUsuarios } from '../../services/usuarios';
import { ESTADOS } from '../../utils/estadosInscripcion';
import './Asignar.css';

// Función fuera del componente para que useLista no recargue en cada render
function cargarAsignados(capacitacionId) {
    return capacitacionId ? listarInscripciones({ capacitacion_id: capacitacionId }) : Promise.resolve([]);
}

function normalizar(texto) {
    return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

export default function Asignar() {
    const toast = useToast();

    const capacitaciones = useLista(listarCapacitaciones);
    const usuarios = useLista(listarUsuarios);

    const [capacitacionId, setCapacitacionId] = useState('');
    const asignados = useLista(cargarAsignados, capacitacionId);

    const [seleccion, setSeleccion] = useState([]);
    const [fechaLimite, setFechaLimite] = useState('');
    const [texto, setTexto] = useState('');
    const [confirmando, setConfirmando] = useState(false);
    const [procesando, setProcesando] = useState(false);

    const activas = capacitaciones.filas.filter((fila) => fila.activa);
    const capacitacion = activas.find((fila) => String(fila.id) === capacitacionId) ?? null;

    const docentes = usuarios.filas.filter((fila) => fila.rol === 'docente' && fila.activo && fila.estado_registro === 'aprobado');
    const filtro = normalizar(texto.trim());
    const visibles = docentes.filter(
        (d) => !filtro || normalizar(`${d.nombres} ${d.apellidos} ${d.correo}`).includes(filtro),
    );

    // Docente -> su inscripción ya existente en la capacitación elegida
    const yaAsignados = new Map(asignados.filas.map((fila) => [fila.usuario_id, fila]));
    const disponibles = visibles.filter((d) => !yaAsignados.has(d.id));
    const todosMarcados =
        disponibles.length > 0 && disponibles.every((d) => seleccion.includes(d.id));

    const opciones = [
        { valor: '', texto: capacitaciones.cargando ? 'Cargando...' : 'Elige una capacitación' },
        ...activas.map((fila) => ({ valor: String(fila.id), texto: fila.titulo })),
    ];

    function elegirCapacitacion(evento) {
        setCapacitacionId(evento.target.value);
        setSeleccion([]);
    }

    function alternar(id) {
        setSeleccion((actual) =>
            actual.includes(id) ? actual.filter((valor) => valor !== id) : [...actual, id],
        );
    }

    function alternarTodos() {
        const ids = disponibles.map((d) => d.id);
        setSeleccion((actual) =>
            todosMarcados
                ? actual.filter((id) => !ids.includes(id))
                : [...new Set([...actual, ...ids])],
        );
    }

    async function asignar() {
        setProcesando(true);
        try {
            const { asignadas, omitidos } = await asignarCapacitacion({
                capacitacion_id: Number(capacitacionId),
                usuario_ids: seleccion,
                fecha_limite: fechaLimite,
            });
            const nuevas = `${asignadas} ${asignadas === 1 ? 'docente asignado' : 'docentes asignados'}.`;
            toast.exito(
                omitidos.length > 0
                    ? `${nuevas} Ya la tenían: ${omitidos.map((o) => o.nombre).join(', ')}.`
                    : nuevas,
            );
            setSeleccion([]);
            setFechaLimite('');
            asignados.recargar();
            capacitaciones.recargar();
        } catch (err) {
            toast.error(err.message);
        } finally {
            setProcesando(false);
            setConfirmando(false);
        }
    }

    const error = capacitaciones.error || usuarios.error;
    const cargandoInicial =
        (capacitaciones.cargando && capacitaciones.filas.length === 0) ||
        (usuarios.cargando && usuarios.filas.length === 0);

    function reintentar() {
        capacitaciones.recargar();
        usuarios.recargar();
    }

    return (
        <>
            <div className="page-header">
                <div>
                    <h1>Asignar capacitación</h1>
                    <p className="page-header__sub">
                        Elige una capacitación activa, marca a los docentes y confirma.
                    </p>
                </div>
            </div>

            {error ? (
                <Alert
                    accion={
                        <Button variant="secondary" size="sm" onClick={reintentar}>
                            Reintentar
                        </Button>
                    }
                >
                    {error}
                </Alert>
            ) : cargandoInicial ? (
                <Spinner texto="Cargando..." />
            ) : (
                <>
                    <div className="asignar-datos">
                        <Select
                            label="Capacitación"
                            opciones={opciones}
                            value={capacitacionId}
                            onChange={elegirCapacitacion}
                            hint={
                                activas.length === 0
                                    ? 'No hay capacitaciones activas. Crea o activa una en «Capacitaciones».'
                                    : undefined
                            }
                        />
                        <Input
                            label="Fecha límite (opcional)"
                            type="date"
                            value={fechaLimite}
                            onChange={(evento) => setFechaLimite(evento.target.value)}
                            disabled={!capacitacion}
                        />
                    </div>

                    {!capacitacion ? (
                        <p className="cap-vacio">Elige una capacitación para ver a los docentes.</p>
                    ) : (
                        <section aria-label="Docentes">
                            <div className="toolbar">
                                <div className="toolbar__buscar">
                                    <Input
                                        label="Buscar docente"
                                        type="search"
                                        value={texto}
                                        onChange={(evento) => setTexto(evento.target.value)}
                                        placeholder="Nombre, apellido o correo"
                                    />
                                </div>
                                <Button
                                    variant="secondary"
                                    disabled={disponibles.length === 0}
                                    onClick={alternarTodos}
                                >
                                    {todosMarcados ? 'Quitar selección' : 'Marcar todos los visibles'}
                                </Button>
                                <span className="toolbar__conteo" aria-live="polite">
                                    {seleccion.length} {seleccion.length === 1 ? 'seleccionado' : 'seleccionados'}
                                </span>
                            </div>

                            {asignados.error && (
                                <div className="form-error">
                                    <Alert>{asignados.error}</Alert>
                                </div>
                            )}

                            {visibles.length === 0 ? (
                                <p className="cap-vacio">
                                    {docentes.length === 0
                                        ? 'No hay docentes activos. Crea uno en «Docentes».'
                                        : `No se encontraron docentes con «${texto.trim()}».`}
                                </p>
                            ) : (
                                <ul className={`asignar-lista${asignados.cargando ? ' is-loading' : ''}`}>
                                    {visibles.map((d) => {
                                        const existente = yaAsignados.get(d.id);
                                        const estado = existente ? ESTADOS[existente.estado] : null;
                                        return (
                                            <li key={d.id}>
                                                <label
                                                    className={`asignar-fila${existente ? ' asignar-fila--bloqueada' : ''}`}
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={existente ? false : seleccion.includes(d.id)}
                                                        disabled={Boolean(existente)}
                                                        onChange={() => alternar(d.id)}
                                                    />
                                                    <Avatar
                                                        nombres={d.nombres}
                                                        apellidos={d.apellidos}
                                                        src={d.foto_url}
                                                        size="sm"
                                                    />
                                                    <span className="asignar-fila__texto">
                                                        <strong>{d.nombres} {d.apellidos}</strong>
                                                        <small>
                                                            {[d.correo, d.sede].filter(Boolean).join(' · ')}
                                                        </small>
                                                    </span>
                                                    {existente && (
                                                        <span className="asignar-fila__estado">
                                                            Ya asignado
                                                            <Badge tono={estado.tono}>
                                                                {estado.texto} · {existente.progreso}%
                                                            </Badge>
                                                        </span>
                                                    )}
                                                </label>
                                            </li>
                                        );
                                    })}
                                </ul>
                            )}

                            <div className="form-actions">
                                <Button disabled={seleccion.length === 0} onClick={() => setConfirmando(true)}>
                                    Asignar
                                </Button>
                            </div>
                        </section>
                    )}
                </>
            )}

            <Modal
                abierto={confirmando}
                titulo="Confirmar asignación"
                onCerrar={() => !procesando && setConfirmando(false)}
            >
                {capacitacion && (
                    <>
                        <p>
                            ¿Asignar <strong>{capacitacion.titulo}</strong> a{' '}
                            <strong>
                                {seleccion.length} {seleccion.length === 1 ? 'docente' : 'docentes'}
                            </strong>
                            {fechaLimite ? ` con fecha límite del ${fechaLimite.split('-').reverse().join('/')}` : ''}?
                        </p>
                        <div className="form-actions">
                            <Button variant="secondary" disabled={procesando} onClick={() => setConfirmando(false)}>
                                Cancelar
                            </Button>
                            <Button disabled={procesando} onClick={asignar}>
                                {procesando ? 'Asignando...' : 'Confirmar'}
                            </Button>
                        </div>
                    </>
                )}
            </Modal>
        </>
    );
}
