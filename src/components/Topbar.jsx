import { useAuth } from '../context/AuthContext'

export default function Topbar() {
  const { usuario, rol } = useAuth()
  const iniciales = `${usuario?.nombre?.[0] || ''}${usuario?.apellido?.[0] || ''}`.toUpperCase()

  return (
    <header className="topbar-eva">
      {/* Search */}
      <div className="flex-1 relative" style={{ maxWidth: 480 }}>
        <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--texto-3)' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <input
          type="text"
          placeholder="Buscar alumnos, folios o incidencias..."
          className="w-full text-sm"
          style={{
            paddingLeft: 36, paddingRight: 16, paddingTop: 9, paddingBottom: 9,
            background: 'var(--crema)', border: '1px solid var(--crema-borde)',
            borderRadius: 10, color: 'var(--texto-1)', fontFamily: 'Lato, sans-serif', outline: 'none',
          }}
          onFocus={e => { e.target.style.borderColor = 'var(--verde-medio)'; e.target.style.boxShadow = '0 0 0 3px rgba(45,106,79,0.08)' }}
          onBlur={e => { e.target.style.borderColor = 'var(--crema-borde)'; e.target.style.boxShadow = 'none' }}
        />
      </div>

      {/* Right side */}
      <div className="flex items-center gap-1 ml-auto">
        {/* Bell */}
        <button
          className="relative w-9 h-9 rounded-xl flex items-center justify-center transition"
          style={{ color: 'var(--texto-2)' }}
          onMouseEnter={e => e.currentTarget.style.background = 'var(--crema)'}
          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
          </svg>
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full" style={{ background: '#ef4444' }} />
        </button>

        {/* Mail */}
        <button
          className="w-9 h-9 rounded-xl flex items-center justify-center transition"
          style={{ color: 'var(--texto-2)' }}
          onMouseEnter={e => e.currentTarget.style.background = 'var(--crema)'}
          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
        </button>

        <div className="w-px h-6 mx-2" style={{ background: 'var(--crema-borde)' }} />

        {/* User info */}
        <div className="flex items-center gap-3">
          <div className="text-right">
            <p className="text-xs font-bold uppercase" style={{ color: 'var(--texto-3)', letterSpacing: '0.06em', fontFamily: 'Lato, sans-serif', lineHeight: 1.2 }}>
              {rol || 'Usuario'}
            </p>
            <p className="text-sm font-bold" style={{ color: 'var(--texto-1)', fontFamily: 'Lato, sans-serif', lineHeight: 1.3 }}>
              {usuario?.nombre} {usuario?.apellido}
            </p>
          </div>
          <div
            className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold shrink-0"
            style={{ background: 'var(--verde-oscuro)', color: 'white', fontFamily: 'Lato, sans-serif' }}
          >
            {iniciales}
          </div>
        </div>
      </div>
    </header>
  )
}
