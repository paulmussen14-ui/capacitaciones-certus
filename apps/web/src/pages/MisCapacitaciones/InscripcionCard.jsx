import Badge from '../../components/Badge/Badge';
import BarraProgreso from '../../components/BarraProgreso/BarraProgreso';
import Button from '../../components/Button/Button';
import { ESTADOS } from '../../utils/estadosInscripcion';
import { formatearFecha } from '../../utils/formato';
import { describirPlazo, diasHasta } from '../../utils/plazos';
import { Portada } from '../Capacitaciones/CapacitacionCard';

export default function InscripcionCard({ inscripcion, onAbrir, onDescargar }) {
    const i = inscripcion;
    const estado = ESTADOS[i.estado];
    const completada = i.estado === 'completada';
    const plazo = completada ? null : describirPlazo(diasHasta(i.fecha_limite));

    return (
        <article className="cap-card">
            <div className="cap-card__media">
                <Portada capacitacion={{ id: i.capacitacion_id, titulo: i.titulo, imagen_url: i.imagen_url }} />
                <span className="cap-card__estado">
                    <Badge tono={estado.tono}>{estado.texto}</Badge>
                </span>
            </div>

            <div className="cap-card__cuerpo">
                <h2 className="cap-card__titulo">{i.titulo}</h2>
                {i.descripcion && <p className="cap-card__descripcion">{i.descripcion}</p>}

                <dl className="cap-card__datos">
                    <div><dt>Duración</dt><dd>{i.duracion_horas} h</dd></div>
                    <div><dt>Instructor</dt><dd>{i.instructor ?? '—'}</dd></div>
                    <div><dt>Sede</dt><dd>{i.sede ?? '—'}</dd></div>
                    <div>
                        <dt>Fecha límite</dt>
                        <dd>
                            {i.fecha_limite ? formatearFecha(i.fecha_limite) : '—'}{' '}
                            {plazo && <Badge tono={plazo.tono}>{plazo.texto}</Badge>}
                        </dd>
                    </div>
                </dl>

                <div className="insc-progreso">
                    <BarraProgreso valor={i.progreso} />
                    <span className="insc-progreso__valor">{i.progreso}%</span>
                </div>
            </div>

            <footer className="cap-card__acciones">
                {completada ? (
                    i.constancia_id ? (
                        <Button
                            size="sm"
                            variant="secondary"
                            aria-label={`Descargar constancia de ${i.titulo}`}
                            onClick={() => onDescargar(i)}
                        >
                            Descargar constancia
                        </Button>
                    ) : (
                        <span className="insc-nota">Capacitación completada</span>
                    )
                ) : i.tiene_contenido ? (
                    <Button size="sm" aria-label={`Abrir ${i.titulo}`} onClick={() => onAbrir(i)}>
                        {i.progreso > 0 ? 'Continuar' : 'Empezar'}
                    </Button>
                ) : (
                    <span className="insc-nota">Contenido en preparación</span>
                )}
            </footer>
        </article>
    );
}
