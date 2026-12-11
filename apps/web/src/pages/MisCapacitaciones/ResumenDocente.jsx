import Badge from '../../components/Badge/Badge';
import BarraProgreso from '../../components/BarraProgreso/BarraProgreso';
import Button from '../../components/Button/Button';
import { useAuth } from '../../hooks/useAuth';
import { formatearFecha } from '../../utils/formato';
import { describirPlazo, diasHasta } from '../../utils/plazos';
import './ResumenDocente.css';

function Anillo({ valor }) {
    const radio = 52;
    const circunferencia = 2 * Math.PI * radio;

    return (
        <div className="anillo" role="img" aria-label={`Avance general: ${valor}%`}>
            <svg viewBox="0 0 120 120" width="120" height="120" aria-hidden="true">
                <circle className="anillo__pista" cx="60" cy="60" r={radio} />
                <circle
                    className="anillo__valor"
                    cx="60"
                    cy="60"
                    r={radio}
                    strokeDasharray={circunferencia}
                    strokeDashoffset={circunferencia * (1 - valor / 100)}
                    transform="rotate(-90 60 60)"
                />
            </svg>
            <span className="anillo__texto">{valor}%</span>
        </div>
    );
}

function Dato({ valor, etiqueta, color }) {
    return (
        <div className="stat" style={{ '--stat-color': color }}>
            <span className="stat__valor">{valor}</span>
            <span className="stat__etiqueta">{etiqueta}</span>
        </div>
    );
}

function frase(total, completadas, avance) {
    if (total > 0 && completadas === total) return '¡Completaste todas tus capacitaciones!';
    if (avance === 0) return 'Es un buen momento para empezar';
    if (avance < 50) return 'Ya diste los primeros pasos, sigue así';
    return 'Vas por muy buen camino';
}

export default function ResumenDocente({ inscripciones, onAbrir }) {
    const { usuario } = useAuth();

    const total = inscripciones.length;
    const completadas = inscripciones.filter((i) => i.estado === 'completada');
    const enCurso = inscripciones.filter((i) => i.estado === 'en_curso');
    const horasLogradas = completadas.reduce((suma, i) => suma + i.duracion_horas, 0);
    const horasTotales = inscripciones.reduce((suma, i) => suma + i.duracion_horas, 0);
    const avance = total === 0 ? 0 : Math.round(inscripciones.reduce((suma, i) => suma + i.progreso, 0) / total);

    // Lo último en lo que trabajó; si no hay nada en curso, la primera pendiente
    const continuar =
        [...enCurso].sort((a, b) => new Date(b.actualizado_en) - new Date(a.actualizado_en))[0] ??
        inscripciones.find((i) => i.estado === 'pendiente') ??
        null;

    const proximas = inscripciones
        .filter((i) => i.estado !== 'completada' && i.fecha_limite)
        .sort((a, b) => a.fecha_limite.localeCompare(b.fecha_limite))
        .slice(0, 3);

    const nombre = usuario?.nombres?.split(' ')[0];

    return (
        <section className="resumen" aria-label="Resumen de tu avance">
            <div className="resumen__hero">
                <Anillo valor={avance} />
                <div>
                    <p className="resumen__saludo">{nombre ? `Hola, ${nombre}` : 'Hola'}</p>
                    <h2>{frase(total, completadas.length, avance)}</h2>
                    <p className="resumen__detalle">
                        {completadas.length} de {total} {total === 1 ? 'capacitación completada' : 'capacitaciones completadas'}
                        {' · '}
                        {horasLogradas} de {horasTotales} h
                    </p>
                </div>
            </div>

            <div className="resumen__stats">
                <Dato valor={total} etiqueta="Asignadas" color="var(--color-primary)" />
                <Dato valor={enCurso.length} etiqueta="En curso" color="var(--color-warning)" />
                <Dato valor={completadas.length} etiqueta="Completadas" color="var(--color-success)" />
                <Dato valor={`${horasLogradas} h`} etiqueta="Horas acumuladas" color="var(--color-accent)" />
            </div>

            <div className="resumen__paneles">
                <article className="panel">
                    <h3>Continúa donde lo dejaste</h3>
                    {continuar ? (
                        <>
                            <p className="panel__titulo">{continuar.titulo}</p>
                            <div className="insc-progreso insc-progreso--form">
                                <BarraProgreso valor={continuar.progreso} />
                                <span className="insc-progreso__valor">{continuar.progreso}%</span>
                            </div>
                            {continuar.tiene_contenido ? (
                                <Button size="sm" aria-label={`Abrir ${continuar.titulo}`} onClick={() => onAbrir(continuar)}>
                                    {continuar.progreso > 0 ? 'Continuar' : 'Empezar'}
                                </Button>
                            ) : (
                                <p className="text-muted">El contenido de este curso aún está en preparación.</p>
                            )}
                        </>
                    ) : (
                        <p className="text-muted">No tienes capacitaciones por continuar. ¡Todo al día!</p>
                    )}
                </article>

                <article className="panel">
                    <h3>Próximas fechas límite</h3>
                    {proximas.length === 0 ? (
                        <p className="text-muted">No tienes fechas límite pendientes.</p>
                    ) : (
                        <ul className="proximos">
                            {proximas.map((i) => {
                                const plazo = describirPlazo(diasHasta(i.fecha_limite));
                                return (
                                    <li key={i.id} className="proximos__item">
                                        <span className="proximos__texto">
                                            <strong>{i.titulo}</strong>
                                            <small>{formatearFecha(i.fecha_limite)}</small>
                                        </span>
                                        <Badge tono={plazo.tono}>{plazo.texto}</Badge>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </article>
            </div>
        </section>
    );
}
