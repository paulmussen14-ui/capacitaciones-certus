import { Outlet } from 'react-router-dom';
import Navbar from '../Navbar/Navbar';
import { useAuth } from '../../hooks/useAuth';
// Mismo espaciado de contenido que el panel del administrador
import '../AdminLayout/AdminLayout.css';

const ENLACES_DOCENTE = [
    { to: '/docente', texto: 'Mis capacitaciones', end: true },
    { to: '/docente/constancias', texto: 'Mis constancias' },
];

export default function DocenteLayout() {
    const { usuario, cerrarSesion } = useAuth();

    return (
        <>
            <Navbar enlaces={ENLACES_DOCENTE} usuario={usuario} onCerrarSesion={cerrarSesion} />
            <main className="container admin-main">
                <Outlet />
            </main>
        </>
    );
}
