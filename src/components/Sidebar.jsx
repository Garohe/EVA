import { NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'

const icons = {
  '/dashboard': (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
    </svg>
  ),
  '/alumnos': (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  ),
  '/asistencia': (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
    </svg>
  ),
  '/calificaciones': (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
    </svg>
  ),
  '/reportes': (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
    </svg>
  ),
  '/usuarios': (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  ),
}

export default function Sidebar() {
  const { usuario, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => { logout(); navigate('/login') }

  const rol = usuario?.rol?.nombre_rol || ''

  const links = [
    { to: '/dashboard',      label: 'Inicio',          roles: ['Administrador', 'Docente', 'Coordinador', 'Secretaria', 'Estudiante', 'Padre/Tutor'] },
    { to: '/alumnos',        label: 'Alumnos',         roles: ['Administrador', 'Docente', 'Coordinador', 'Secretaria', 'Estudiante'] },
    { to: '/asistencia',     label: 'Asistencia',      roles: ['Administrador', 'Docente', 'Coordinador'] },
    { to: '/calificaciones', label: 'Calificaciones',  roles: ['Administrador', 'Docente', 'Coordinador'] },
    { to: '/reportes',       label: 'Reportes',        roles: ['Administrador', 'Docente', 'Coordinador', 'Secretaria'] },
    { to: '/usuarios',       label: 'Configuración',   roles: ['Administrador'] },
  ]

  const linksVisibles = links.filter(l => l.roles.includes(rol))
  const iniciales = `${usuario?.nombre?.[0] || ''}${usuario?.apellido?.[0] || ''}`.toUpperCase()

  return (
    <aside
      className="flex flex-col min-h-screen"
      style={{ width: '15rem', background: 'var(--verde-oscuro)', borderRight: '1px solid rgba(255,255,255,0.06)', flexShrink: 0 }}
    >
      {/* Logo */}
      <div className="px-5 py-6" style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
        <div className="flex items-center gap-3 anim-fade-in-left">
          <div
            className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: 'var(--dorado)', boxShadow: '0 2px 12px rgba(201,150,59,0.45)' }}
          >
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
            </svg>
          </div>
          <div>
            <p className="font-black text-base leading-tight" style={{ color: 'white', fontFamily: 'Lato, sans-serif', letterSpacing: '-0.01em' }}>
              EVA EST 34
            </p>
            <p className="text-xs font-bold tracking-widest uppercase" style={{ color: 'var(--dorado)', fontFamily: 'Lato, sans-serif', fontSize: '0.6rem', letterSpacing: '0.12em' }}>
              OAXACA, MÉXICO
            </p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-5 flex flex-col gap-0.5">
        <p className="text-xs font-bold uppercase tracking-widest px-3 mb-3" style={{ color: 'rgba(255,255,255,0.22)', fontFamily: 'Lato, sans-serif', fontSize: '0.62rem' }}>
          Menú Principal
        </p>
        {linksVisibles.map((link, i) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all anim-fade-in-left anim-delay-${Math.min(i + 1, 4)}`}
            style={({ isActive }) => ({
              background: isActive ? 'rgba(201,150,59,0.14)' : 'transparent',
              color: isActive ? 'var(--dorado-claro)' : 'rgba(255,255,255,0.55)',
              fontWeight: isActive ? 700 : 400,
              borderLeft: isActive ? '2px solid var(--dorado)' : '2px solid transparent',
              fontFamily: 'Lato, sans-serif',
            })}
            onMouseEnter={e => {
              if (!e.currentTarget.style.background.includes('0.14')) {
                e.currentTarget.style.background = 'rgba(255,255,255,0.05)'
                e.currentTarget.style.color = 'rgba(255,255,255,0.85)'
              }
            }}
            onMouseLeave={e => {
              if (!e.currentTarget.style.background.includes('0.14')) {
                e.currentTarget.style.background = 'transparent'
                e.currentTarget.style.color = 'rgba(255,255,255,0.55)'
              }
            }}
          >
            {icons[link.to]}
            {link.label}
          </NavLink>
        ))}
      </nav>

      <div className="mx-5 mb-4" style={{ height: '1px', background: 'linear-gradient(to right, transparent, rgba(201,150,59,0.3), transparent)' }} />

      {/* User */}
      <div className="px-4 pb-5 flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <div
            className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
            style={{ background: 'var(--dorado)', color: 'var(--verde-oscuro)', fontFamily: 'Lato, sans-serif' }}
          >
            {iniciales}
          </div>
          <div className="overflow-hidden">
            <p className="text-sm font-bold truncate leading-tight text-white" style={{ fontFamily: 'Lato, sans-serif' }}>
              {usuario?.nombre} {usuario?.apellido}
            </p>
            <p className="text-xs truncate" style={{ color: 'rgba(255,255,255,0.40)', fontFamily: 'Lato, sans-serif' }}>
              {usuario?.rol?.nombre_rol}
            </p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full text-xs py-2 rounded-xl flex items-center justify-center gap-1.5 transition-all"
          style={{ color: 'rgba(255,255,255,0.38)', fontFamily: 'Lato, sans-serif', border: '1px solid rgba(255,255,255,0.07)' }}
          onMouseEnter={e => { e.currentTarget.style.background = 'rgba(201,150,59,0.10)'; e.currentTarget.style.color = 'var(--dorado-claro)'; e.currentTarget.style.borderColor = 'rgba(201,150,59,0.25)' }}
          onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'rgba(255,255,255,0.38)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.07)' }}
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
