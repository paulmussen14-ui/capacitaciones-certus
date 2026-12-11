import './ResumenCumplimiento.css';

// resumen: { inscripciones, completadas, en_curso, pendientes, porcentaje_cumplimiento }
export default function ResumenCumplimiento({ resumen, cargando = false }) {
    const r = resumen;
    const tarjetas = [
        { etiqueta: 'Cumplimiento', valor: `${r.porcentaje_cumplimiento}%`, destacada: true },
        { etiqueta: 'Inscripciones', valor: r.inscripciones },
        { etiqueta: 'Completadas', valor: r.completadas },
        { etiqueta: 'En curso', valor: r.en_curso },
        { etiqueta: 'Pendientes', valor: r.pendientes },
    ];

    // Gráfica simple: una barra dividida por estado
    const segmentos = [
        { clave: 'completada', texto: 'Completadas', cantidad: r.completadas },
        { clave: 'en_curso', texto: 'En curso', cantidad: r.en_curso },
        { clave: 'pendiente', texto: 'Pendientes', cantidad: r.pendientes },
    ];
    const descripcion = segmentos.map((s) => `${s.texto}: ${s.cantidad}`).join(', ');

    return (
        <div className={`resumen-cumplimiento${cargando ? ' is-loading' : ''}`} aria-busy={cargando}>
            <div className="resumen-cumplimiento__tarjetas">
                {tarjetas.map((t) => (
                    <div
                        key={t.etiqueta}
                        className={`resumen-tarjeta${t.destacada ? ' resumen-tarjeta--destacada' : ''}`}
                    >
                        <span className="resumen-tarjeta__valor">{t.valor}</span>
                        <span className="resumen-tarjeta__etiqueta">{t.etiqueta}</span>
                    </div>
                ))}
            </div>

            <div
                className="resumen-barra"
                role="img"
                aria-label={r.inscripciones === 0 ? 'Sin inscripciones' : descripcion}
            >
                {r.inscripciones > 0 &&
                    segmentos
                        .filter((s) => s.cantidad > 0)
                        .map((s) => (
                            <span
                                key={s.clave}
                                className={`resumen-barra__tramo resumen-barra__tramo--${s.clave}`}
                                style={{ width: `${(s.cantidad * 100) / r.inscripciones}%` }}
                                title={`${s.texto}: ${s.cantidad}`}
                            />
                        ))}
            </div>
            <ul className="resumen-leyenda">
                {segmentos.map((s) => (
                    <li key={s.clave}>
                        <span className={`resumen-leyenda__punto resumen-barra__tramo--${s.clave}`} aria-hidden="true" />
                        {s.texto}
                    </li>
                ))}
            </ul>
        </div>
    );
}
