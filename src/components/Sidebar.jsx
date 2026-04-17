import { NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'

export default function Sidebar() {
  const { usuario, logout, esAdmin } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => { logout(); navigate('/login') }

  const rol = usuario?.rol?.nombre_rol || ''

  const links = [
    { to: '/dashboard', label: 'Panel Principal', roles: ['Administrador', 'Docente', 'Estudiante', 'Padre/Tutor'] },
    { to: '/alumnos', label: 'Alumnos', roles: ['Administrador', 'Docente', 'Estudiante'] },
    { to: '/asistencia', label: 'Asistencia', roles: ['Administrador', 'Docente'] },
    { to: '/calificaciones', label: 'Calificaciones', roles: ['Administrador', 'Docente'] },
    { to: '/usuarios', label: 'Usuarios', roles: ['Administrador'] },
    { to: '/reportes', label: 'Reportes', roles: ['Administrador', 'Docente'] },
  ]

  const linksVisibles = links.filter(l => l.roles.includes(rol))

  return (
    <aside className="w-56 bg-[#1a2744] text-white flex flex-col min-h-screen">
      {/* Logo */}
      <div className="px-6 py-7 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-blue-500 flex items-center justify-center font-black text-xs tracking-tight flex-shrink-0">
            EST
          </div>
          <div>
            <p className="font-bold text-sm">SisAcadémico</p>
            <p className="text-white/50 text-xs">Técnica No. 34</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-4 py-6 flex flex-col gap-1">
        <p className="text-white/40 text-[10px] font-bold uppercase tracking-widest px-2 mb-3">Menú</p>
        {linksVisibles.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) =>
              `block px-3 py-2.5 rounded-lg text-sm transition-all ${
                isActive
                  ? 'bg-blue-600 text-white font-semibold'
                  : 'text-white/70 hover:bg-white/10 hover:text-white'
              }`
            }
          >
            {link.label}
          </NavLink>
        ))}
      </nav>

      {/* User */}
      <div className="px-4 py-5 border-t border-white/10">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-9 h-9 rounded-full bg-blue-500 flex items-center justify-center text-xs font-bold flex-shrink-0 uppercase">
            {usuario?.nombre?.[0]}{usuario?.apellido?.[0]}
          </div>
          <div className="overflow-hidden">
            <p className="text-sm font-semibold truncate leading-tight">{usuario?.nombre} {usuario?.apellido}</p>
            <p className="text-white/50 text-xs truncate">{usuario?.rol?.nombre_rol}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full text-xs text-white/60 hover:text-white hover:bg-white/10 py-2 rounded-lg transition flex items-center justify-center gap-1.5"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
          Cerrar sesión
        </button>
      </div>
    </aside>
  )
}
