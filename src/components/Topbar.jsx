import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

export default function Topbar() {
  const { usuario, rol } = useAuth()
  const navigate = useNavigate()
  const iniciales = `${usuario?.nombre?.[0] || ''}${usuario?.apellido?.[0] || ''}`.toUpperCase()

  const [query, setQuery] = useState('')
  const [resultados, setResultados] = useState([])
  const [abierto, setAbierto] = useState(false)
  const [buscando, setBuscando] = useState(false)
  const refBox = useRef(null)
  const timerRef = useRef(null)

  useEffect(() => {
    const handler = (e) => {
      if (refBox.current && !refBox.current.contains(e.target)) setAbierto(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const buscar = async (texto) => {
    if (!texto.trim() || texto.length < 2) { setResultados([]); setAbierto(false); return }
    setBuscando(true)
    const term = `%${texto}%`
    const { data } = await supabase
      .from('alumno')
      .select('id_alumno, nombre, apellido, grupo(nombre_grupo)')
      .or(`nombre.ilike.${term},apellido.ilike.${term},id_alumno.eq.${isNaN(texto) ? 0 : texto}`)
      .limit(8)

    setResultados(data || [])
    setAbierto(true)
    setBuscando(false)
  }

  const handleChange = (e) => {
    const val = e.target.value
    setQuery(val)
    clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => buscar(val), 350)
  }

  const seleccionar = (alumno) => {
    setQuery('')
    setAbierto(false)
    setResultados([])
    navigate('/alumnos')
  }

  const esPadre = rol === 'Padre/Tutor'

  return (
    <header className="topbar-eva">
      {/* Search - oculto para padres */}
      {esPadre ? <div className="flex-1" /> : <div className="flex-1 relative" style={{ maxWidth: 480 }} ref={refBox}>
        <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--texto-3)' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <input
          type="text"
          placeholder="Buscar alumnos por nombre o matrícula..."
          value={query}
          onChange={handleChange}
          onFocus={() => { if (resultados.length > 0) setAbierto(true) }}
          className="w-full text-sm"
          style={{
            paddingLeft: 36, paddingRight: 16, paddingTop: 9, paddingBottom: 9,
            background: 'var(--crema)', border: '1px solid var(--crema-borde)',
            borderRadius: 10, color: 'var(--texto-1)', fontFamily: 'Lato, sans-serif', outline: 'none',
          }}
        />

        {abierto && (
          <div style={{
            position: 'absolute', top: '100%', left: 0, right: 0, marginTop: 6,
            background: 'white', borderRadius: 14, border: '1px solid #e2e8f0',
            boxShadow: '0 12px 32px rgba(0,0,0,0.12)', zIndex: 9999, overflow: 'hidden',
          }}>
            {buscando ? (
              <div style={{ padding: '12px 16px', textAlign: 'center', color: '#94a3b8', fontSize: '0.8rem' }}>
                Buscando...
              </div>
            ) : resultados.length === 0 ? (
              <div style={{ padding: '12px 16px', textAlign: 'center', color: '#94a3b8', fontSize: '0.8rem' }}>
                No se encontraron resultados
              </div>
            ) : (
              resultados.map(a => (
                <button
                  key={a.id_alumno}
                  onClick={() => seleccionar(a)}
                  style={{
                    width: '100%', display: 'flex', alignItems: 'center', gap: 10,
                    padding: '10px 14px', border: 'none', background: 'white',
                    cursor: 'pointer', textAlign: 'left', transition: 'background 0.15s',
                    borderBottom: '1px solid #f8fafc',
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'}
                  onMouseLeave={e => e.currentTarget.style.background = 'white'}
                >
                  <div style={{
                    width: 34, height: 34, borderRadius: 10,
                    background: 'linear-gradient(135deg, #1B4332, #2d6a4f)',
                    color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '0.7rem', fontWeight: 800, flexShrink: 0,
                  }}>
                    {a.nombre?.[0]}{a.apellido?.[0]}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontSize: '0.8rem', fontWeight: 700, color: '#1e293b', margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {a.nombre} {a.apellido}
                    </p>
                    <p style={{ fontSize: '0.65rem', color: '#94a3b8', margin: 0, fontWeight: 600 }}>
                      Matrícula: {a.id_alumno} · {a.grupo?.nombre_grupo || 'Sin grupo'}
                    </p>
                  </div>
                  <svg width="14" height="14" fill="none" stroke="#94a3b8" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              ))
            )}
            {resultados.length > 0 && (
              <button
                onClick={() => { setAbierto(false); setQuery(''); navigate('/alumnos') }}
                style={{
                  width: '100%', padding: '10px 14px', border: 'none',
                  background: '#f8fafc', cursor: 'pointer', textAlign: 'center',
                  fontSize: '0.75rem', fontWeight: 700, color: '#1B4332',
                }}
                onMouseEnter={e => e.currentTarget.style.background = '#ecfdf5'}
                onMouseLeave={e => e.currentTarget.style.background = '#f8fafc'}
              >
                Ver todos los alumnos
              </button>
            )}
          </div>
        )}
      </div>}

      {/* Right side */}
      <div className="flex items-center gap-1 ml-auto">
        {!esPadre && <>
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
        </>}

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
