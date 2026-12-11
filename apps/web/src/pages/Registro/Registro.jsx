import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import Button from "../../components/Button/Button";
import Logo from "../../components/Logo/Logo";
import { useAuth } from "../../hooks/useAuth";
import { registrarDocente } from "../../services/auth";
import { rutaPorRol } from "../../utils/rutaPorRol";
// Reutiliza el aspecto de la pantalla de ingreso
import "../Login/Login.css";

const INICIAL = {
    nombres: "",
    apellidos: "",
    correo: "",
    password: "",
    sede: "",
    programa: "",
};

export default function Registro() {
    const { usuario, cargando } = useAuth();
    const [datos, setDatos] = useState(INICIAL);
    const [error, setError] = useState("");
    const [enviando, setEnviando] = useState(false);
    const [enviado, setEnviado] = useState(false);

    if (!cargando && usuario) {
        return <Navigate to={rutaPorRol(usuario.rol)} replace />;
    }

    function cambiar(evento) {
        setDatos((anterior) => ({ ...anterior, [evento.target.name]: evento.target.value }));
    }

    async function manejarEnvio(evento) {
        evento.preventDefault();
        setError("");
        setEnviando(true);
        try {
            await registrarDocente({
                ...datos,
                nombres: datos.nombres.trim(),
                apellidos: datos.apellidos.trim(),
                correo: datos.correo.trim(),
                sede: datos.sede.trim() || undefined,
                programa: datos.programa.trim() || undefined,
            });
            setEnviado(true);
        } catch (err) {
            setError(err.message);
        } finally {
            setEnviando(false);
        }
    }

    return (
        <main className="login">
            <aside className="login__brand">
                <div className="login__brand-inner">
                    <span className="login__pill">CERTUS</span>
                    <h2 className="login__brand-title">Capacitación Docente</h2>
                    <p className="login__brand-text">
                        Solicita tu cuenta de docente. Un administrador revisará tu solicitud y,
                        cuando la apruebe, podrás ingresar con tu correo institucional.
                    </p>
                </div>
            </aside>

            <section className="login__panel">
                <div className="login__card">
                    <Logo size="lg" />
                    {enviado ? (
                        <>
                            <h1 className="login__title">Solicitud enviada</h1>
                            <p className="text-muted">
                                Si el correo es válido, tu solicitud quedó pendiente de aprobación.
                                Cuando un administrador la apruebe podrás iniciar sesión.
                            </p>
                            <Link to="/login">Volver al ingreso</Link>
                        </>
                    ) : (
                        <>
                            <h1 className="login__title">Crear cuenta de docente</h1>
                            <p className="text-muted">Usa tu correo institucional.</p>

                            <form className="login__form" onSubmit={manejarEnvio} noValidate>
                                <label className="login__field">
                                    <span>Nombres</span>
                                    <input name="nombres" value={datos.nombres} onChange={cambiar} required autoFocus />
                                </label>
                                <label className="login__field">
                                    <span>Apellidos</span>
                                    <input name="apellidos" value={datos.apellidos} onChange={cambiar} required />
                                </label>
                                <label className="login__field">
                                    <span>Correo institucional</span>
                                    <input
                                        type="email"
                                        name="correo"
                                        autoComplete="username"
                                        placeholder="nombre@certus.edu.pe"
                                        value={datos.correo}
                                        onChange={cambiar}
                                        required
                                    />
                                </label>
                                <label className="login__field">
                                    <span>Contraseña (mínimo 8 caracteres)</span>
                                    <input
                                        type="password"
                                        name="password"
                                        autoComplete="new-password"
                                        value={datos.password}
                                        onChange={cambiar}
                                        required
                                    />
                                </label>
                                <label className="login__field">
                                    <span>Sede (opcional)</span>
                                    <input name="sede" value={datos.sede} onChange={cambiar} />
                                </label>
                                <label className="login__field">
                                    <span>Programa (opcional)</span>
                                    <input name="programa" value={datos.programa} onChange={cambiar} />
                                </label>

                                {error && (
                                    <p className="login__error" role="alert">
                                        {error}
                                    </p>
                                )}

                                <Button type="submit" disabled={enviando}>
                                    {enviando ? "Enviando..." : "Solicitar cuenta"}
                                </Button>
                            </form>
                            <p className="text-muted">
                                ¿Ya tienes cuenta? <Link to="/login">Ingresar</Link>
                            </p>
                        </>
                    )}
                </div>
            </section>
        </main>
    );
}
