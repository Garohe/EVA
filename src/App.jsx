import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Alumnos from './pages/Alumnos'
import Asistencia from './pages/Asistencia'
import Calificaciones from './pages/Calificaciones'
import Reportes from './pages/Reportes'
import Usuarios from './pages/Usuarios'
import IA from './pages/IA'

function RutaProtegida({ children, soloAdmin }) {
  const { usuario, esAdmin } = useAuth()
  if (!usuario) return <Navigate to="/login" replace />
  if (soloAdmin && !esAdmin) return <Navigate to="/dashboard" replace />
  return children
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/dashboard" element={<RutaProtegida><Dashboard /></RutaProtegida>} />
      <Route path="/alumnos" element={<RutaProtegida><Alumnos /></RutaProtegida>} />
      <Route path="/asistencia" element={<RutaProtegida><Asistencia /></RutaProtegida>} />
      <Route path="/calificaciones" element={<RutaProtegida><Calificaciones /></RutaProtegida>} />
      <Route path="/reportes" element={<RutaProtegida><Reportes /></RutaProtegida>} />
      <Route path="/usuarios" element={<RutaProtegida soloAdmin><Usuarios /></RutaProtegida>} />
      <Route path="/ia" element={<RutaProtegida><IA /></RutaProtegida>} />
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
