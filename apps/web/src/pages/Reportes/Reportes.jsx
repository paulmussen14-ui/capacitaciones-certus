import { useState } from 'react';
import Alert from '../../components/Alert/Alert';
import Badge from '../../components/Badge/Badge';
import BarraProgreso from '../../components/BarraProgreso/BarraProgreso';
import Button from '../../components/Button/Button';
import Input from '../../components/Input/Input';
import ResumenCumplimiento from '../../components/ResumenCumplimiento/ResumenCumplimiento';
import Select from '../../components/Select/Select';
import Spinner from '../../components/Spinner/Spinner';
import Table from '../../components/Table/Table';
import { useLista } from '../../hooks/useLista';
import { useToast } from '../../hooks/useToast';
import { listarCapacitaciones } from '../../services/capacitaciones';
import {
    consultaDeFiltros,
    descargarCumplimientoCsv,
    obtenerCumplimiento,
    obtenerResumen,
} from '../../services/reportes';
import { listarUsuarios } from '../../services/usuarios';
import { ESTADOS } from '../../utils/estadosInscripcion';
import { formatearFecha } from '../../utils/formato';
import './Reportes.css';

const FILTROS_VACIOS = {
    sede: '',
    programa: '',
    usuario_id: '',
    capacitacion_id: '',
    estado: '',
    desde: '',
    hasta: '',
};

// useLista espera una lista: el resumen (un solo objeto) viaja dentro de un arreglo
function cargarResumen(consulta) {
    return obtenerResumen(consulta).then((resumen) => [resumen]);
}

function valoresUnicos(lista, campo) {
    return [...new Set(lista.map((fila) => fila[campo]).filter(Boolean))].sort((a, b) =>
        a.localeCompare(b, 'es'),
    );
}

export default function Reportes() {
    const toast = useToast();

    const [filtros, setFiltros] = useState(FILTROS_VACIOS);
    const [exportando, setExportando] = useState(false);

    // Texto estable: cuando cambia un filtro, cambia y se recargan resumen y tabla
    const consulta = consultaDeFiltros(filtros);

    const usuarios = useLista(listarUsuarios);
    const capacitaciones = useLista(listarCapacitaciones);
    const resumen = useLista(cargarResumen, consulta);
    const detalle = useLista(obtenerCumplimiento, consulta);

    const docentes = usuarios.filas.filter((fila) => fila.rol === 'docente');
    const hayFiltros = consulta !== '';

    const opciones = {
        sede: [
            { valor: '', texto: 'Todas las sedes' },
            ...valoresUnicos(docentes, 'sede').map((s) => ({ valor: s, texto: s })),
        ],
        programa: [
            { valor: '', texto: 'Todos los programas' },
            ...valoresUnicos(docentes, 'programa').map((p) => ({ valor: p, texto: p })),
        ],
        docente: [
            { valor: '', texto: 'Todos los docentes' },
            ...docentes.map((d) => ({ valor: String(d.id), texto: `${d.apellidos}, ${d.nombres}` })),
        ],
        capacitacion: [
            { valor: '', texto: 'Todas las capacitaciones' },
            ...capacitaciones.filas.map((c) => ({ valor: String(c.id), texto: c.titulo })),
        ],
        estado: [
            { valor: '', texto: 'Todos los estados' },
            ...Object.entries(ESTADOS).map(([valor, { texto }]) => ({ valor, texto })),
        ],
    };

    function cambiar(campo) {
        return (evento) => setFiltros((actual) => ({ ...actual, [campo]: evento.target.value }));
    }

    async function exportar() {
        setExportando(true);
        try {
            await descargarCumplimientoCsv(consulta);
            toast.exito('Reporte exportado.');
        } catch (err) {
            toast.error(err.message);
        } finally {
            setExportando(false);
        }
    }

    function recargarTodo() {
        resumen.recargar();
        detalle.recargar();
    }

    const error = resumen.error || detalle.error;
    const cargandoInicial = (resumen.cargando && resumen.filas.length === 0) || (detalle.cargando && detalle.filas.length === 0 && !detalle.error);
    const filas = detalle.filas;

    const columnas = [
        {
            clave: 'docente',
            titulo: 'Docente',
            render: (f) => (
                <>
                    <strong>{f.apellidos}, {f.nombres}</strong>
                    <br />
                    <small className="text-muted">{f.correo}</small>
                </>
            ),
        },
        {
            clave: 'sede',
            titulo: 'Sede / Programa',
            render: (f) => (
                <>
                    {f.sede ?? '—'}
                    <br />
                    <small className="text-muted">{f.programa ?? '—'}</small>
                </>
            ),
        },
        { clave: 'titulo', titulo: 'Capacitación' },
        {
            clave: 'estado',
            titulo: 'Estado',
            render: (f) => <Badge tono={ESTADOS[f.estado].tono}>{ESTADOS[f.estado].texto}</Badge>,
        },
        {
            clave: 'progreso',
            titulo: 'Progreso',
            render: (f) => (
                <div className="reportes-progreso">
                    <BarraProgreso valor={f.progreso} />
                    <span>{f.progreso}%</span>
                </div>
            ),
        },
        { clave: 'fecha_limite', titulo: 'Fecha límite', render: (f) => formatearFecha(f.fecha_limite) ?? '—' },
        { clave: 'completada', titulo: 'Completada', render: (f) => formatearFecha(f.completada) ?? '—' },
    ];

    return (
        <>
            <div className="page-header">
                <div>
                    <h1>Reportes</h1>
                    <p className="page-header__sub">
                        Seguimiento del cumplimiento de los docentes. Los filtros se aplican al instante y
                        el CSV exportado usa los mismos filtros.
                    </p>
                </div>
                <Button onClick={exportar} disabled={exportando || cargandoInicial || Boolean(error)}>
                    {exportando ? 'Exportando...' : 'Exportar CSV'}
                </Button>
            </div>

            <section className="reportes-filtros" aria-label="Filtros">
                <Select label="Sede" opciones={opciones.sede} value={filtros.sede} onChange={cambiar('sede')} />
                <Select
                    label="Programa"
                    opciones={opciones.programa}
                    value={filtros.programa}
                    onChange={cambiar('programa')}
                />
                <Select
                    label="Docente"
                    opciones={opciones.docente}
                    value={filtros.usuario_id}
                    onChange={cambiar('usuario_id')}
                />
                <Select
                    label="Capacitación"
                    opciones={opciones.capacitacion}
                    value={filtros.capacitacion_id}
                    onChange={cambiar('capacitacion_id')}
                />
                <Select label="Estado" opciones={opciones.estado} value={filtros.estado} onChange={cambiar('estado')} />
                <Input
                    label="Asignada desde"
                    type="date"
                    value={filtros.desde}
                    max={filtros.hasta || undefined}
                    onChange={cambiar('desde')}
                />
                <Input
                    label="Asignada hasta"
                    type="date"
                    value={filtros.hasta}
                    min={filtros.desde || undefined}
                    onChange={cambiar('hasta')}
                />
                <div className="reportes-filtros__limpiar">
                    <Button variant="secondary" disabled={!hayFiltros} onClick={() => setFiltros(FILTROS_VACIOS)}>
                        Limpiar filtros
                    </Button>
                </div>
            </section>

            {(usuarios.error || capacitaciones.error) && (
                <div className="form-error">
                    <Alert tono="warning">
                        No se pudieron cargar las listas de los filtros. Los resultados siguen siendo correctos.
                    </Alert>
                </div>
            )}

            {error ? (
                <Alert
                    accion={
                        <Button variant="secondary" size="sm" onClick={recargarTodo}>
                            Reintentar
                        </Button>
                    }
                >
                    {error}
                </Alert>
            ) : cargandoInicial ? (
                <Spinner texto="Cargando el reporte..." />
            ) : (
                <>
                    {resumen.filas[0] && (
                        <ResumenCumplimiento resumen={resumen.filas[0]} cargando={resumen.cargando} />
                    )}

                    <p className="toolbar__conteo" aria-live="polite">
                        {filas.length} {filas.length === 1 ? 'resultado' : 'resultados'}
                    </p>

                    <div className={detalle.cargando ? 'is-loading' : undefined} aria-busy={detalle.cargando}>
                        <Table
                            columnas={columnas}
                            filas={filas}
                            descripcion="Cumplimiento de capacitaciones por docente"
                            vacio={
                                hayFiltros
                                    ? 'Ninguna inscripción coincide con los filtros elegidos.'
                                    : 'Aún no hay capacitaciones asignadas.'
                            }
                        />
                    </div>
                </>
            )}
        </>
    );
}
