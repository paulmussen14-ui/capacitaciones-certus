import { Route, Routes } from "react-router-dom";
import AdminLayout from "./components/AdminLayout/AdminLayout";
import DocenteLayout from "./components/DocenteLayout/DocenteLayout";
import ProtectedRoute from "./components/ProtectedRoute/ProtectedRoute";
import RedirectInicio from "./components/ProtectedRoute/RedirectInicio";
import AdminInicio from "./pages/AdminInicio/AdminInicio";
import Asignar from "./pages/Asignar/Asignar";
import Capacitaciones from "./pages/Capacitaciones/Capacitaciones";
import Docentes from "./pages/Docentes/Docentes";
import Contenido from "./pages/Contenido/Contenido";
import Curso from "./pages/Curso/Curso";
import Login from "./pages/Login/Login";
import Registro from "./pages/Registro/Registro";
import Metricas from "./pages/Metricas/Metricas";
import Reportes from "./pages/Reportes/Reportes";
import MisCapacitaciones from "./pages/MisCapacitaciones/MisCapacitaciones";
import MisConstancias from "./pages/MisConstancias/MisConstancias";
import Verificar from "./pages/Verificar/Verificar";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/registro" element={<Registro />} />

      <Route element={<ProtectedRoute roles={["docente"]} />}>
        <Route element={<DocenteLayout />}>
          <Route path="/docente" element={<MisCapacitaciones />} />
          <Route path="/docente/curso/:inscripcionId" element={<Curso />} />
          <Route path="/docente/constancias" element={<MisConstancias />} />
        </Route>
      </Route>

      {/* Pública: el QR de la constancia llega aquí sin iniciar sesión */}
      <Route path="/verificar" element={<Verificar />} />
      <Route path="/verificar/:codigo" element={<Verificar />} />

      <Route element={<ProtectedRoute roles={["administrador"]} />}>
        <Route element={<AdminLayout />}>
          <Route path="/admin" element={<AdminInicio />} />
          <Route path="/admin/capacitaciones" element={<Capacitaciones />} />
          <Route path="/admin/capacitaciones/:id/contenido" element={<Contenido />} />
          <Route path="/admin/docentes" element={<Docentes />} />
          <Route path="/admin/asignar" element={<Asignar />} />
          <Route path="/admin/reportes" element={<Reportes />} />
          <Route path="/admin/metricas" element={<Metricas />} />
        </Route>
      </Route>

      <Route path="*" element={<RedirectInicio />} />
    </Routes>
  );
}