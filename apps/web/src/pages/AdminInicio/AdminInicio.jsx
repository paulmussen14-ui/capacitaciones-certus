import { Link } from 'react-router-dom';
import Alert from '../../components/Alert/Alert';
import Button from '../../components/Button/Button';
import Card from '../../components/Card/Card';
import ResumenCumplimiento from '../../components/ResumenCumplimiento/ResumenCumplimiento';
import Spinner from '../../components/Spinner/Spinner';
import { useAuth } from '../../hooks/useAuth';
import { useLista } from '../../hooks/useLista';
import { obtenerResumen } from '../../services/reportes';
import './AdminInicio.css';

// useLista espera una lista: el resumen (un solo objeto) viaja dentro de un arreglo
function cargarResumen() {
    return obtenerResumen().then((resumen) => [resumen]);
}

export default function AdminInicio() {
    const { usuario } = useAuth();
    const { filas, cargando, error, recargar } = useLista(cargarResumen);
    const resumen = filas[0];

    return (
        <>
        <h1>Hola, {usuario.nombres}</h1>
        <p className="text-muted">
            Desde aquí ves el cumplimiento general y administras capacitaciones y cuentas del personal.
        </p>

        <section aria-label="Cumplimiento general" className="inicio-cumplimiento">
            <div className="inicio-cumplimiento__encabezado">
                <h2>Cumplimiento general</h2>
                <Link className="btn btn--secondary btn--sm" to="/admin/reportes">
                    Ver reportes
                </Link>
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
            ) : !resumen ? (
                <Spinner texto="Cargando el resumen..." />
            ) : (
                <ResumenCumplimiento resumen={resumen} cargando={cargando} />
            )}
        </section>

        <div className="inicio-tarjetas">
            <Card titulo="Capacitaciones">
            <p>Crea, edita y desactiva las capacitaciones disponibles para los docentes.</p>
            <Link className="btn btn--primary btn--md" to="/admin/capacitaciones">
                Ir a capacitaciones
            </Link>
            </Card>

            <Card titulo="Docentes">
            <p>Da de alta cuentas, actualiza sus datos o desactívalas cuando ya no correspondan.</p>
            <Link className="btn btn--primary btn--md" to="/admin/docentes">
                Ir a docentes
            </Link>
            </Card>

            <Card titulo="Reportes">
            <p>Filtra el cumplimiento por sede, programa, docente o estado y expórtalo a CSV.</p>
            <Link className="btn btn--primary btn--md" to="/admin/reportes">
                Ir a reportes
            </Link>
            </Card>

            <Card titulo="Métricas">
            <p>Mira qué docentes llevan el mejor progreso en sus capacitaciones.</p>
            <Link className="btn btn--primary btn--md" to="/admin/metricas">
                Ir a métricas
            </Link>
            </Card>
        </div>
        </>
    );
}
