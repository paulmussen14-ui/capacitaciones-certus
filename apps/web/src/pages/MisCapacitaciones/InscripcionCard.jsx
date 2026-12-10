import Badge from '../../components/Badge/Badge';
import BarraProgreso from '../../components/BarraProgreso/BarraProgreso';
import Button from '../../components/Button/Button';
import { ESTADOS } from '../../utils/estadosInscripcion';
import { formatearFecha, hoyISO } from '../../utils/formato';
import { Portada } from '../Capacitaciones/CapacitacionCard';

export default function InscripcionCard({ inscripcion, onActualizar }) {
    const i = inscripcion;
    const estado = ESTADOS[i.estado];
    const completada = i.estado === 'completada';
    const vencida = !completada && i.fecha_limite && i.fecha_limite < hoyISO();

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
                            {vencida && <Badge tono="danger">Vencida</Badge>}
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
                    <span className="insc-nota">
                        {i.tiene_constancia ? 'Constancia emitida' : 'Capacitación completada'}
                    </span>
                ) : (
                    <Button size="sm" aria-label={`Actualizar progreso de ${i.titulo}`} onClick={() => onActualizar(i)}>
                        Actualizar progreso
                    </Button>
                )}
            </footer>
        </article>
    );
}
