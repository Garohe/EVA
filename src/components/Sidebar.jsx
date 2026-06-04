import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const NAV_ICONS = {
  '/dashboard': (
    <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
    </svg>
  ),
  '/alumnos': (
    <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  ),
  '/asistencia': (
    <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
    </svg>
  ),
  '/calificaciones': (
    <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
    </svg>
  ),
  '/reportes': (
    <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
    </svg>
  ),
  '/usuarios': (
    <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  ),
  '/ia': (
    <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
    </svg>
  ),
}

function NavItem({ to, label, icon }) {
  const [hover, setHover] = useState(false)
  return (
    <NavLink
      to={to}
      style={({ isActive }) => ({
        display: 'flex', alignItems: 'center', gap: 10,
        padding: '7px 8px', borderRadius: 12, textDecoration: 'none',
        background: isActive ? 'rgba(27,67,50,0.07)' : hover ? '#f5f3ef' : 'transparent',
        color: isActive || hover ? 'var(--verde-oscuro)' : '#5c5650',
        fontWeight: isActive ? 700 : 500,
        borderLeft: `3px solid ${isActive ? 'var(--verde-oscuro)' : 'transparent'}`,
        fontFamily: 'Lato, sans-serif', fontSize: '0.875rem', transition: 'all 0.15s',
      })}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      {({ isActive }) => (
        <>
          <div style={{
            width: 36, height: 36, borderRadius: 10, flexShrink: 0,
            background: isActive || hover ? 'rgba(27,67,50,0.12)' : '#f0ece4',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: isActive || hover ? 'var(--verde-oscuro)' : '#8a8078',
            transition: 'all 0.15s',
          }}>
            {icon}
          </div>
          {label}
        </>
      )}
    </NavLink>
  )
}


export default function Sidebar() {
  const { usuario, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => { logout(); navigate('/login') }

  const rol = usuario?.rol?.nombre_rol || ''
  const iniciales = `${usuario?.nombre?.[0] || ''}${usuario?.apellido?.[0] || ''}`.toUpperCase()

  const links = [
    { to: '/dashboard',      label: 'Inicio',         roles: ['Administrador', 'Coordinador', 'Secretaria', 'Estudiante'] },
    { to: '/alumnos',        label: 'Alumnos',        roles: ['Administrador', 'Coordinador', 'Secretaria', 'Estudiante'] },
    { to: '/asistencia',     label: 'Asistencia',     roles: ['Administrador', 'Docente', 'Coordinador', 'Padre/Tutor'] },
    { to: '/calificaciones', label: 'Calificaciones', roles: ['Administrador', 'Docente', 'Coordinador', 'Secretaria', 'Estudiante', 'Padre/Tutor'] },
    { to: '/reportes',       label: 'Reportes',       roles: ['Administrador', 'Coordinador', 'Secretaria'] },
    { to: '/usuarios',       label: 'Configuración',  roles: ['Administrador'] },
    { to: '/ia',             label: 'Inteligencia IA', roles: ['Administrador', 'Docente', 'Coordinador', 'Padre/Tutor'] },
  ]

  const linksVisibles = links.filter(l => l.roles.includes(rol))

  return (
    <aside style={{
      width: '15rem',
      background: 'white',
      borderRight: '1px solid rgba(201,150,59,0.2)',
      boxShadow: '2px 0 16px rgba(0,0,0,0.04)',
      display: 'flex',
      flexDirection: 'column',
      minHeight: '100vh',
      flexShrink: 0,
    }}>

      {/* ── Logo ── */}
      <div style={{ padding: '18px 16px 14px', borderBottom: '1px solid #f0ece4', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 40, height: 40, borderRadius: 12,
            background: 'var(--verde-oscuro)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexShrink: 0,
          }}>
            <svg width="20" height="20" fill="none" stroke="white" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0112 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
            </svg>
          </div>
          <div>
            <p style={{ fontFamily: 'Lato, sans-serif', fontWeight: 900, fontSize: '0.95rem', color: 'var(--verde-oscuro)', lineHeight: 1.2, margin: 0 }}>
              E.S.T. 34
            </p>
            <p style={{ fontFamily: 'Lato, sans-serif', fontSize: '0.56rem', fontWeight: 700, color: 'var(--dorado)', letterSpacing: '0.13em', textTransform: 'uppercase', margin: 0 }}>
              OAXACA, MÉXICO
            </p>
          </div>
        </div>
        <button
          style={{ color: '#c0b8ae', background: 'none', border: 'none', cursor: 'pointer', padding: '4px 6px', borderRadius: 6, fontSize: '0.8rem', fontWeight: 700, fontFamily: 'Lato, sans-serif', lineHeight: 1 }}
          onMouseEnter={e => { e.currentTarget.style.background = '#f5f3ef'; e.currentTarget.style.color = 'var(--verde-oscuro)' }}
          onMouseLeave={e => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = '#c0b8ae' }}
          title="Colapsar"
        >
          «
        </button>
      </div>

      {/* ── Menú principal ── */}
      <nav style={{ padding: '14px 10px 8px', display: 'flex', flexDirection: 'column', gap: 2 }}>
        <p style={{ fontFamily: 'Lato, sans-serif', fontSize: '0.58rem', fontWeight: 700, color: '#c0b8ae', letterSpacing: '0.14em', textTransform: 'uppercase', padding: '0 8px', marginBottom: 6 }}>
          MENÚ PRINCIPAL
        </p>

        {linksVisibles.map((link) => (
          <NavItem key={link.to} to={link.to} label={link.label} icon={NAV_ICONS[link.to]} />
        ))}
      </nav>

      {/* ── Accesos rápidos (filtrados por rol) ── */}
      {!['Padre/Tutor'].includes(rol) && (() => {
        const accesos = [
          {
            label: 'Agregar alumno',
            to: '/alumnos',
            roles: ['Administrador', 'Coordinador', 'Secretaria'],
            icon: (
              <svg width="17" height="17" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
              </svg>
            ),
          },
          {
            label: 'Registrar asistencia',
            to: '/asistencia',
            roles: ['Administrador', 'Docente', 'Coordinador'],
            icon: (
              <svg width="17" height="17" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            ),
          },
        ].filter(a => a.roles.includes(rol))
        if (accesos.length === 0) return null
        return <div style={{ padding: '8px 10px', borderTop: '1px solid #f0ece4', marginTop: 4 }}>
        <p style={{ fontFamily: 'Lato, sans-serif', fontSize: '0.58rem', fontWeight: 700, color: '#c0b8ae', letterSpacing: '0.14em', textTransform: 'uppercase', padding: '0 8px', marginBottom: 6, marginTop: 6 }}>
          ACCESOS RÁPIDOS
        </p>

        {accesos.map((item) => (
          <button
            key={item.label}
            onClick={() => navigate(item.to)}
            style={{
              display: 'flex', alignItems: 'center', gap: 10,
              width: '100%', padding: '7px 8px', borderRadius: 12,
              background: 'transparent', border: 'none', cursor: 'pointer',
              color: '#5c5650', fontFamily: 'Lato, sans-serif', fontSize: '0.875rem', fontWeight: 500,
              textAlign: 'left', transition: 'all 0.15s',
            }}
            onMouseEnter={e => { e.currentTarget.style.background = '#f5f3ef'; e.currentTarget.style.color = 'var(--verde-oscuro)' }}
            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#5c5650' }}
          >
            <div style={{ width: 36, height: 36, borderRadius: 10, background: '#f0ece4', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, color: '#8a8078' }}>
              {item.icon}
            </div>
            {item.label}
          </button>
        ))}
      </div>
      })()}

      <div style={{ flex: 1 }} />

      {/* ── Usuario ── */}
      <div style={{ padding: '10px 12px 16px', borderTop: '1px solid #f0ece4' }}>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 10,
          padding: '10px 10px', borderRadius: 12,
          background: '#fafaf8', border: '1px solid #f0ece4',
          marginBottom: 8, cursor: 'default',
        }}>
          <div style={{ position: 'relative', flexShrink: 0 }}>
            <div style={{
              width: 38, height: 38, borderRadius: '50%',
              background: 'var(--verde-oscuro)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'white', fontSize: '0.78rem', fontWeight: 700, fontFamily: 'Lato, sans-serif',
            }}>
              {iniciales}
            </div>
            <div style={{
              position: 'absolute', bottom: 0, right: 0,
              width: 10, height: 10, borderRadius: '50%',
              background: '#22c55e', border: '2px solid white',
            }} />
          </div>
          <div style={{ flex: 1, overflow: 'hidden' }}>
            <p style={{ fontFamily: 'Lato, sans-serif', fontWeight: 700, fontSize: '0.85rem', color: '#2a2520', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {usuario?.nombre} {usuario?.apellido}
            </p>
            <p style={{ fontFamily: 'Lato, sans-serif', fontSize: '0.72rem', color: '#9e9589', margin: 0 }}>
              {usuario?.rol?.nombre_rol}
            </p>
          </div>
          <svg width="14" height="14" fill="none" stroke="#c0b8ae" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
          </svg>
        </div>

        <button
          onClick={handleLogout}
          style={{
            width: '100%', padding: '9px 12px',
            borderRadius: 12, background: '#fafaf8',
            border: '1px solid #e8e2d8', cursor: 'pointer',
            color: '#6b6560', fontFamily: 'Lato, sans-serif',
            fontSize: '0.8rem', fontWeight: 600,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            gap: 7, transition: 'all 0.15s',
          }}
          onMouseEnter={e => { e.currentTarget.style.background = '#fef2f2'; e.currentTarget.style.borderColor = '#fecaca'; e.currentTarget.style.color = '#dc2626' }}
          onMouseLeave={e => { e.currentTarget.style.background = '#fafaf8'; e.currentTarget.style.borderColor = '#e8e2d8'; e.currentTarget.style.color = '#6b6560' }}
        >
          <svg width="15" height="15" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
          Cerrar sesión
        </button>
      </div>
    </aside>
  )
}
