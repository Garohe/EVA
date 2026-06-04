import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { PERMISOS_MODULO } from './lib/permisos'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Alumnos from './pages/Alumnos'
import Asistencia from './pages/Asistencia'
import Calificaciones from './pages/Calificaciones'
import Reportes from './pages/Reportes'
import Usuarios from './pages/Usuarios'
import IA from './pages/IA'

function RutaProtegida({ children, rolesPermitidos }) {
  const { usuario, rol } = useAuth()
  if (!usuario) return <Navigate to="/login" replace />
  if (rolesPermitidos && !rolesPermitidos.includes(rol)) {
    const redir = (rol === 'Padre/Tutor' || rol === 'Docente') ? '/asistencia' : '/dashboard'
    return <Navigate to={redir} replace />
  }
  return children
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/dashboard" element={<RutaProtegida rolesPermitidos={PERMISOS_MODULO.dashboard}><Dashboard /></RutaProtegida>} />
      <Route path="/alumnos" element={<RutaProtegida rolesPermitidos={PERMISOS_MODULO.alumnos}><Alumnos /></RutaProtegida>} />
      <Route path="/asistencia" element={<RutaProtegida rolesPermitidos={PERMISOS_MODULO.asistencia}><Asistencia /></RutaProtegida>} />
      <Route path="/calificaciones" element={<RutaProtegida rolesPermitidos={PERMISOS_MODULO.calificaciones}><Calificaciones /></RutaProtegida>} />
      <Route path="/reportes" element={<RutaProtegida rolesPermitidos={PERMISOS_MODULO.reportes}><Reportes /></RutaProtegida>} />
      <Route path="/usuarios" element={<RutaProtegida rolesPermitidos={PERMISOS_MODULO.usuarios}><Usuarios /></RutaProtegida>} />
      <Route path="/ia" element={<RutaProtegida rolesPermitidos={PERMISOS_MODULO.ia}><IA /></RutaProtegida>} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}
