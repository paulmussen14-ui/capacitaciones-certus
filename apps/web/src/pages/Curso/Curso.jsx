import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Alert from '../../components/Alert/Alert';
import Badge from '../../components/Badge/Badge';
import BarraProgreso from '../../components/BarraProgreso/BarraProgreso';
import Button from '../../components/Button/Button';
import Spinner from '../../components/Spinner/Spinner';
import { useToast } from '../../hooks/useToast';
import { marcarLeccionLeida, obtenerCurso, responderCuestionario } from '../../services/curso';
import Cuestionario from './Cuestionario';
import './Curso.css';

export default function Curso() {
    const { inscripcionId } = useParams();
    const toast = useToast();
    const [curso, setCurso] = useState(null);
    const [error, setError] = useState('');

    const cargar = useCallback(async () => {
        try {
            setCurso(await obtenerCurso(inscripcionId));
            setError('');
        } catch (err) {
            setError(err.message);
        }
    }, [inscripcionId]);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        cargar();
    }, [cargar]);

    function avisarSiCompleto(inscripcion) {
        if (inscripcion.estado === 'completada') {
            toast.exito('¡Capacitación completada! Se emitió tu constancia.');
        }
    }

    async function leer(leccionId) {
        try {
            const { inscripcion } = await marcarLeccionLeida(inscripcionId, leccionId);
            avisarSiCompleto(inscripcion);
            await cargar();
        } catch (err) {
            toast.error(err.message);
        }
    }

    async function responder(moduloId, respuestas) {
        const { resultado, inscripcion } = await responderCuestionario(inscripcionId, moduloId, respuestas);
        if (resultado.aprobado) avisarSiCompleto(inscripcion);
        await cargar();
        return resultado;
    }

    if (error) {
        return (
            <>
                <Link to="/docente" className="curso__volver">← Mis capacitaciones</Link>
                <Alert accion={<Button variant="secondary" size="sm" onClick={cargar}>Reintentar</Button>}>
                    {error}
                </Alert>
            </>
        );
    }
    if (!curso) return <Spinner texto="Cargando el curso..." />;

    const { inscripcion } = curso;
    const completada = inscripcion.estado === 'completada';

    return (
        <>
            <Link to="/docente" className="curso__volver">← Mis capacitaciones</Link>
            <div className="page-header">
                <div>
                    <h1>{inscripcion.titulo}</h1>
                    <p className="page-header__sub">
                        Lee las lecciones y aprueba cada cuestionario con {curso.nota_minima} / 100 o más.
                    </p>
                </div>
            </div>

            <div className="insc-progreso">
                <BarraProgreso valor={inscripcion.progreso} />
                <span className="insc-progreso__valor">{inscripcion.progreso}%</span>
            </div>
            {completada && <Alert tono="info">Completaste esta capacitación. Puedes repasar el contenido.</Alert>}

            {curso.modulos.length === 0 && (
                <Alert tono="info">Esta capacitación todavía no tiene contenido.</Alert>
            )}

            {curso.modulos.map((modulo) => (
                <section key={modulo.id} className="curso__modulo">
                    <h2>{modulo.orden}. {modulo.titulo}</h2>
                    {modulo.lecciones.map((leccion) => (
                        <details key={leccion.id} className="leccion">
                            <summary>
                                <span>{leccion.titulo}</span>
                                {leccion.leida ? <Badge tono="success">Leída</Badge> : <Badge tono="warning">Por leer</Badge>}
                            </summary>
                            <div className="leccion__cuerpo">
                                <p className="leccion__texto">{leccion.contenido}</p>
                                {!leccion.leida && !completada && (
                                    <Button size="sm" onClick={() => leer(leccion.id)}>
                                        Marcar como leída
                                    </Button>
                                )}
                            </div>
                        </details>
                    ))}
                    {modulo.cuestionario && (
                        <Cuestionario
                            key={modulo.id}
                            modulo={modulo}
                            notaMinima={curso.nota_minima}
                            onEnviar={responder}
                        />
                    )}
                </section>
            ))}
        </>
    );
}
