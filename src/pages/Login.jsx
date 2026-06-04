import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

const MAX_INTENTOS = 5
const inputFocus = { borderColor: 'var(--verde-medio)', boxShadow: '0 0 0 3px rgba(45,106,79,0.10)' }
const inputBlur  = { borderColor: '#e2ddd6', boxShadow: 'none' }

export default function Login() {
  const [modoLogin, setModoLogin] = useState('personal') // 'personal' | 'padre'
  const [numeroControl, setNumeroControl] = useState('')
  const [contrasena, setContrasena]       = useState('')
  const [error, setError]                 = useState('')
  const [intentos, setIntentos]           = useState(0)
  const [bloqueado, setBloqueado]         = useState(false)
  const [cargando, setCargando]           = useState(false)
  const [mostrarPass, setMostrarPass]     = useState(false)

  // Estado para login de padres
  const [telPadre, setTelPadre] = useState('')
  const [matriculaHijo, setMatriculaHijo] = useState('')

  const [modalRecuperar, setModalRecuperar] = useState(false)

  const navigate = useNavigate()
  const { login } = useAuth()

  const cerrarRecuperar = () => setModalRecuperar(false)

  const handleLogin = async (e) => {
    e.preventDefault()
    setError('')
    if (bloqueado) { setError('Cuenta bloqueada temporalmente. Intenta en 5 minutos.'); return }
    setCargando(true)
    const { data, error: dbError } = await supabase
      .from('usuario').select('*, rol(nombre_rol)')
      .eq('id_usuario', numeroControl).eq('contrasena', contrasena).single()
    setCargando(false)
    if (dbError || !data) {
      const n = intentos + 1
      setIntentos(n)
      if (n >= MAX_INTENTOS) {
        setBloqueado(true)
        setError('Demasiados intentos fallidos. Cuenta bloqueada 5 minutos.')
        setTimeout(() => { setBloqueado(false); setIntentos(0) }, 5 * 60 * 1000)
      } else {
        setError(`Número de control o contraseña incorrectos. (${n}/${MAX_INTENTOS} intentos)`)
      }
      return
    }
    login(data)
    const destino = data.rol?.nombre_rol === 'Docente' ? '/asistencia' : '/dashboard'
    navigate(destino)
  }

  const handleLoginPadre = async (e) => {
    e.preventDefault()
    setError('')
    if (!telPadre.trim() || !matriculaHijo.trim()) {
      setError('Ingresa tu teléfono y la matrícula de tu hijo/a.')
      return
    }
    setCargando(true)

    // 1. Buscar alumno por matrícula y teléfono del tutor
    const { data: alumno } = await supabase
      .from('alumno')
      .select('id_alumno, id_tutor')
      .eq('id_alumno', matriculaHijo.trim())
      .eq('telefono_tutor', telPadre.trim())
      .single()

    if (!alumno) {
      setCargando(false)
      setError('Teléfono o matrícula incorrectos. Verifica los datos o contacta a la administración.')
      return
    }

    if (!alumno.id_tutor) {
      setCargando(false)
      setError('Este alumno no tiene un tutor vinculado. Contacta a la administración.')
      return
    }

    // 2. Buscar el padre_tutor para obtener id_usuario
    const { data: padre } = await supabase
      .from('padre_tutor')
      .select('id_usuario')
      .eq('id_tutor', alumno.id_tutor)
      .single()

    if (!padre?.id_usuario) {
      setCargando(false)
      setError('No se encontró cuenta de usuario vinculada. Contacta a la administración.')
      return
    }

    // 3. Obtener datos del usuario
    const { data: usr } = await supabase
      .from('usuario')
      .select('*, rol(nombre_rol)')
      .eq('id_usuario', padre.id_usuario)
      .single()

    setCargando(false)

    if (!usr) {
      setError('No se encontró cuenta de usuario. Contacta a la administración.')
      return
    }

    login(usr)
    navigate('/asistencia')
  }


  return (
    <div style={{ height: '100vh', display: 'flex', overflow: 'hidden' }} className="patron-textil">

      {/* ── PANEL IZQUIERDO ── */}
      <div className="hidden lg:flex" style={{ width: '44%', padding: 20, paddingRight: 10 }}>
        <div style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: 'var(--verde-oscuro)',
          borderRadius: 20,
          border: '1px solid rgba(201,150,59,0.28)',
          boxShadow: '0 8px 40px rgba(0,0,0,0.35)',
          padding: '44px 44px 28px',
          position: 'relative',
          overflow: 'hidden',
        }}>
          {/* Patrón textil interior */}
          <div style={{
            position: 'absolute', inset: 0, pointerEvents: 'none',
            backgroundImage: 'repeating-linear-gradient(60deg,rgba(201,150,59,0.05) 0,rgba(201,150,59,0.05) 1px,transparent 0,transparent 50%),repeating-linear-gradient(120deg,rgba(201,150,59,0.05) 0,rgba(201,150,59,0.05) 1px,transparent 0,transparent 50%)',
            backgroundSize: '22px 38px',
          }} />
          {/* Línea dorada superior */}
          <div style={{
            position: 'absolute', top: 0, left: 0, right: 0, height: 3, pointerEvents: 'none',
            background: 'linear-gradient(90deg, transparent, var(--dorado), transparent)',
          }} />

          {/* Contenido superior */}
          <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
            <div style={{
              width: 64, height: 64, borderRadius: 16,
              background: 'var(--dorado)',
              boxShadow: '0 6px 24px rgba(201,150,59,0.45)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              marginBottom: 20,
            }}>
              <svg width="30" height="30" fill="none" stroke="white" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 14l9-5-9-5-9 5 9 5z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0112 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
              </svg>
            </div>

            <p style={{ color: 'var(--dorado)', fontFamily: 'Lato, sans-serif', fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.2em', textTransform: 'uppercase', marginBottom: 12 }}>
              Escuela Secundaria Técnica
            </p>

            <h1 style={{ fontFamily: 'Playfair Display, Georgia, serif', fontSize: '4.8rem', fontWeight: 700, color: 'white', lineHeight: 1, margin: 0 }}>
              No. 34
            </h1>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '16px 0' }}>
              <span style={{ width: 44, height: 1, background: 'rgba(201,150,59,0.4)', display: 'inline-block' }} />
              <svg width="12" height="12" fill="var(--dorado)" viewBox="0 0 24 24">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
              </svg>
              <span style={{ width: 44, height: 1, background: 'rgba(201,150,59,0.4)', display: 'inline-block' }} />
            </div>

            <p style={{ color: 'rgba(255,255,255,0.55)', fontFamily: 'Lato, sans-serif', fontStyle: 'italic', fontSize: '1rem', marginBottom: 14 }}>
              Zaachila, Oaxaca
            </p>

            <p style={{ color: 'rgba(255,255,255,0.32)', fontFamily: 'Lato, sans-serif', fontSize: '0.85rem', lineHeight: 1.6, maxWidth: 230 }}>
              Plataforma de gestión académica para el seguimiento de alumnos, calificaciones y asistencia.
            </p>
          </div>

          {/* Iconos de características */}
          <div style={{ position: 'relative', display: 'flex', justifyContent: 'center', gap: 20, marginTop: 32 }}>
            {[
              { label: 'Seguimiento\nacadémico', icon: <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/></svg> },
              { label: 'Calificaciones\nal día',  icon: <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z"/></svg> },
              { label: 'Asistencia\ncontrolada', icon: <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg> },
            ].map((f, i) => (
              <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, textAlign: 'center', maxWidth: 80 }}>
                <div style={{
                  width: 40, height: 40, borderRadius: 12,
                  background: 'rgba(255,255,255,0.08)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: 'rgba(255,255,255,0.65)',
                }}>
                  {f.icon}
                </div>
                <p style={{ color: 'rgba(255,255,255,0.45)', fontFamily: 'Lato, sans-serif', fontSize: '0.6rem', lineHeight: 1.35, whiteSpace: 'pre-line' }}>
                  {f.label}
                </p>
              </div>
            ))}
          </div>

          {/* Copyright */}
          <p style={{ position: 'relative', textAlign: 'center', fontSize: '0.7rem', color: 'rgba(255,255,255,0.18)', fontFamily: 'Lato, sans-serif', marginTop: 20 }}>
            © {new Date().getFullYear()} E.S.T. No. 34 · Zaachila, Oaxaca
          </p>
        </div>
      </div>

      {/* ── PANEL DERECHO ── */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20, paddingLeft: 10 }}>
        <div style={{ width: '100%', maxWidth: 380 }} className="anim-fade-in-up">

          {/* Tarjeta formulario */}
          <div style={{
            background: 'white',
            borderRadius: 20,
            boxShadow: '0 24px 64px rgba(0,0,0,0.22), 0 4px 16px rgba(0,0,0,0.1)',
            border: '1px solid rgba(255,255,255,0.15)',
            overflow: 'hidden',
          }}>
            {/* Barra tricolor */}
            <div style={{ height: 4, background: 'linear-gradient(90deg, var(--verde-oscuro) 0%, var(--dorado) 50%, var(--verde-medio) 100%)' }} />

            <div style={{ padding: '28px 32px 32px' }}>
              {/* Encabezado */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24, paddingBottom: 20, borderBottom: '1px solid #f0ece4' }}>
                <div style={{
                  width: 42, height: 42, borderRadius: '50%',
                  background: 'var(--verde-oscuro)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                }}>
                  <svg width="20" height="20" fill="none" stroke="white" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 14l9-5-9-5-9 5 9 5z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0112 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
                  </svg>
                </div>
                <div>
                  <h2 style={{ fontFamily: 'Playfair Display, Georgia, serif', fontSize: '1.4rem', fontWeight: 700, color: 'var(--verde-oscuro)', lineHeight: 1.2, margin: 0 }}>
                    Iniciar Sesión
                  </h2>
                  <p style={{ fontSize: '0.72rem', color: '#9e9589', fontFamily: 'Lato, sans-serif', marginTop: 2 }}>
                    Portal Académico · E.S.T. No. 34
                  </p>
                </div>
              </div>

              {/* Tabs de login */}
              <div style={{ display: 'flex', gap: 4, background: '#f8f5f0', padding: 4, borderRadius: 12, marginBottom: 20 }}>
                <button
                  type="button"
                  onClick={() => { setModoLogin('personal'); setError('') }}
                  style={{
                    flex: 1, padding: '8px 12px', borderRadius: 9, border: 'none', cursor: 'pointer',
                    fontFamily: 'Lato, sans-serif', fontSize: '0.75rem', fontWeight: 700, transition: '0.2s',
                    background: modoLogin === 'personal' ? 'var(--verde-oscuro)' : 'transparent',
                    color: modoLogin === 'personal' ? 'white' : '#9e9589',
                  }}
                >
                  Personal Escolar
                </button>
                <button
                  type="button"
                  onClick={() => { setModoLogin('padre'); setError('') }}
                  style={{
                    flex: 1, padding: '8px 12px', borderRadius: 9, border: 'none', cursor: 'pointer',
                    fontFamily: 'Lato, sans-serif', fontSize: '0.75rem', fontWeight: 700, transition: '0.2s',
                    background: modoLogin === 'padre' ? 'var(--verde-oscuro)' : 'transparent',
                    color: modoLogin === 'padre' ? 'white' : '#9e9589',
                  }}
                >
                  Padre / Tutor
                </button>
              </div>

              {modoLogin === 'personal' ? (
              <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {/* Número de control */}
                <div>
                  <label style={{ display: 'block', fontSize: '0.68rem', fontWeight: 700, color: '#6b6560', fontFamily: 'Lato, sans-serif', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 7 }}>
                    Número de Control
                  </label>
                  <div style={{ position: 'relative' }}>
                    <svg style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', width: 16, height: 16, color: '#b0a99e' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/>
                    </svg>
                    <input
                      type="text"
                      placeholder="Ingresa tu número de control"
                      value={numeroControl}
                      onChange={e => setNumeroControl(e.target.value)}
                      disabled={bloqueado}
                      className="input-institucional"
                      style={{ width: '100%', paddingLeft: 40, paddingRight: 16, paddingTop: 11, paddingBottom: 11, fontSize: '0.875rem', boxSizing: 'border-box' }}
                      onFocus={e => Object.assign(e.target.style, inputFocus)}
                      onBlur={e => Object.assign(e.target.style, inputBlur)}
                      required
                    />
                  </div>
                </div>

                {/* Contraseña */}
                <div>
                  <label style={{ display: 'block', fontSize: '0.68rem', fontWeight: 700, color: '#6b6560', fontFamily: 'Lato, sans-serif', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 7 }}>
                    Contraseña
                  </label>
                  <div style={{ position: 'relative' }}>
                    <svg style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', width: 16, height: 16, color: '#b0a99e' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/>
                    </svg>
                    <input
                      type={mostrarPass ? 'text' : 'password'}
                      placeholder="Tu contraseña"
                      value={contrasena}
                      onChange={e => setContrasena(e.target.value)}
                      disabled={bloqueado}
                      className="input-institucional"
                      style={{ width: '100%', paddingLeft: 40, paddingRight: 44, paddingTop: 11, paddingBottom: 11, fontSize: '0.875rem', boxSizing: 'border-box' }}
                      onFocus={e => Object.assign(e.target.style, inputFocus)}
                      onBlur={e => Object.assign(e.target.style, inputBlur)}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setMostrarPass(!mostrarPass)}
                      style={{ position: 'absolute', right: 13, top: '50%', transform: 'translateY(-50%)', color: '#b0a99e', background: 'none', border: 'none', cursor: 'pointer', padding: 0, display: 'flex' }}
                      onMouseEnter={e => e.currentTarget.style.color = 'var(--verde-medio)'}
                      onMouseLeave={e => e.currentTarget.style.color = '#b0a99e'}
                    >
                      {mostrarPass
                        ? <svg width="17" height="17" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"/></svg>
                        : <svg width="17" height="17" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
                      }
                    </button>
                  </div>
                </div>

                {/* Error */}
                {error && (
                  <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', borderRadius: 10, padding: '10px 12px', fontSize: '0.78rem', display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                    <svg style={{ width: 15, height: 15, flexShrink: 0, marginTop: 1 }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/>
                    </svg>
                    {error}
                  </div>
                )}

                {/* Botón principal */}
                <button
                  type="submit"
                  disabled={cargando || bloqueado}
                  className="btn-primario"
                  style={{ width: '100%', padding: '12px 16px', fontSize: '0.9rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 4 }}
                >
                  {cargando
                    ? <><svg style={{ width: 16, height: 16 }} className="animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>Verificando...</>
                    : <><svg style={{ width: 16, height: 16 }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/></svg>Iniciar Sesión</>
                  }
                </button>

                {/* Separador */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span style={{ flex: 1, height: 1, background: '#f0ece4' }} />
                  <span style={{ fontSize: '0.75rem', color: '#b0a99e', fontFamily: 'Lato, sans-serif' }}>o</span>
                  <span style={{ flex: 1, height: 1, background: '#f0ece4' }} />
                </div>

                {/* Recuperar acceso */}
                <button
                  type="button"
                  onClick={() => setModalRecuperar(true)}
                  style={{
                    width: '100%', display: 'flex', alignItems: 'center', gap: 10,
                    padding: '10px 14px', borderRadius: 12,
                    background: '#fdfaf5', border: '1px solid #e8e2d8',
                    cursor: 'pointer', transition: 'all 0.18s',
                  }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--dorado)'; e.currentTarget.style.background = '#fef9ee' }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = '#e8e2d8'; e.currentTarget.style.background = '#fdfaf5' }}
                >
                  <svg style={{ width: 15, height: 15, flexShrink: 0, color: 'var(--dorado)' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
                  </svg>
                  <p style={{ fontSize: '0.78rem', color: '#9e9589', fontFamily: 'Lato, sans-serif', textAlign: 'left', margin: 0 }}>
                    ¿Problemas para acceder?{' '}
                    <span style={{ color: 'var(--verde-oscuro)', fontWeight: 700 }}>Recuperar acceso</span>
                  </p>
                </button>
              </form>
              ) : (
              <form onSubmit={handleLoginPadre} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: 10, padding: '10px 12px', fontSize: '0.78rem', color: '#065f46', display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                  <svg style={{ width: 15, height: 15, flexShrink: 0, marginTop: 1 }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
                  </svg>
                  Ingresa el teléfono con el que te registraron y la matrícula de tu hijo/a para acceder.
                </div>

                {/* Teléfono */}
                <div>
                  <label style={{ display: 'block', fontSize: '0.68rem', fontWeight: 700, color: '#6b6560', fontFamily: 'Lato, sans-serif', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 7 }}>
                    Teléfono registrado
                  </label>
                  <div style={{ position: 'relative' }}>
                    <svg style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', width: 16, height: 16, color: '#b0a99e' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"/>
                    </svg>
                    <input
                      type="tel"
                      placeholder="Ej: 9511234567"
                      value={telPadre}
                      onChange={e => setTelPadre(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      className="input-institucional"
                      style={{ width: '100%', paddingLeft: 40, paddingRight: 16, paddingTop: 11, paddingBottom: 11, fontSize: '0.875rem', boxSizing: 'border-box' }}
                      onFocus={e => Object.assign(e.target.style, inputFocus)}
                      onBlur={e => Object.assign(e.target.style, inputBlur)}
                      required
                    />
                  </div>
                </div>

                {/* Matrícula del hijo */}
                <div>
                  <label style={{ display: 'block', fontSize: '0.68rem', fontWeight: 700, color: '#6b6560', fontFamily: 'Lato, sans-serif', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 7 }}>
                    Matrícula de su hijo/a
                  </label>
                  <div style={{ position: 'relative' }}>
                    <svg style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', width: 16, height: 16, color: '#b0a99e' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2"/>
                    </svg>
                    <input
                      type="text"
                      placeholder="Matrícula del alumno"
                      value={matriculaHijo}
                      onChange={e => setMatriculaHijo(e.target.value)}
                      className="input-institucional"
                      style={{ width: '100%', paddingLeft: 40, paddingRight: 16, paddingTop: 11, paddingBottom: 11, fontSize: '0.875rem', boxSizing: 'border-box' }}
                      onFocus={e => Object.assign(e.target.style, inputFocus)}
                      onBlur={e => Object.assign(e.target.style, inputBlur)}
                      required
                    />
                  </div>
                </div>

                {/* Error */}
                {error && (
                  <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', borderRadius: 10, padding: '10px 12px', fontSize: '0.78rem', display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                    <svg style={{ width: 15, height: 15, flexShrink: 0, marginTop: 1 }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/>
                    </svg>
                    {error}
                  </div>
                )}

                {/* Botón */}
                <button
                  type="submit"
                  disabled={cargando}
                  className="btn-primario"
                  style={{ width: '100%', padding: '12px 16px', fontSize: '0.9rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 4 }}
                >
                  {cargando
                    ? <><svg style={{ width: 16, height: 16 }} className="animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>Verificando...</>
                    : <><svg style={{ width: 16, height: 16 }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/></svg>Acceder como Padre/Tutor</>
                  }
                </button>
              </form>
              )}
            </div>
          </div>

          <p style={{ textAlign: 'center', marginTop: 18, fontSize: '0.72rem', color: 'rgba(253,250,245,0.38)', fontFamily: 'Lato, sans-serif' }}>
            Ciclo Escolar 2024–2025 · E.S.T. No. 34
          </p>
        </div>
      </div>

      {/* ── MODAL RECUPERAR CONTRASEÑA ── */}
      {modalRecuperar && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, background: 'rgba(10,30,20,0.6)', backdropFilter: 'blur(6px)' }}
          onClick={e => { if (e.target === e.currentTarget) cerrarRecuperar() }}
        >
          <div className="anim-fade-in-up" style={{
            width: '100%', maxWidth: 380,
            background: 'white', borderRadius: 20,
            boxShadow: '0 24px 60px rgba(0,0,0,0.3)',
            border: '1px solid rgba(255,255,255,0.2)',
            overflow: 'hidden',
          }}>
            <div style={{ height: 4, background: 'linear-gradient(90deg, var(--verde-oscuro), var(--dorado), var(--verde-medio))' }} />
            <div style={{ padding: '28px 32px 32px' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 22 }}>
                <div>
                  <h3 style={{ fontFamily: 'Playfair Display, Georgia, serif', fontSize: '1.2rem', fontWeight: 700, color: 'var(--verde-oscuro)', margin: 0 }}>
                    Recuperar Acceso
                  </h3>
                  <p style={{ fontSize: '0.76rem', color: '#9e9589', fontFamily: 'Lato, sans-serif', marginTop: 4 }}>
                    Por seguridad, solo un administrador puede restablecer contraseñas
                  </p>
                </div>
                <button onClick={cerrarRecuperar} style={{ color: '#b0a99e', background: 'none', border: 'none', cursor: 'pointer', padding: 0, marginLeft: 12, display: 'flex' }}
                  onMouseEnter={e => e.currentTarget.style.color = '#4a4540'}
                  onMouseLeave={e => e.currentTarget.style.color = '#b0a99e'}>
                  <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/>
                  </svg>
                </button>
              </div>

              <div style={{ textAlign: 'center', padding: '8px 0' }}>
                <div style={{ width: 60, height: 60, borderRadius: '50%', background: '#fff7ed', border: '2px solid #fed7aa', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                  <svg width="28" height="28" fill="none" stroke="#d97706" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/>
                  </svg>
                </div>
                <p style={{ fontFamily: 'Lato, sans-serif', fontWeight: 700, color: 'var(--verde-oscuro)', marginBottom: 8, fontSize: '0.95rem' }}>
                  Acude a la administración
                </p>
                <p style={{ fontSize: '0.82rem', color: '#9e9589', fontFamily: 'Lato, sans-serif', lineHeight: 1.6, marginBottom: 20 }}>
                  Para proteger tu cuenta, el restablecimiento de contraseña solo puede realizarlo el administrador del sistema desde el módulo de Configuración.
                </p>
                <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 12, padding: '12px 16px', marginBottom: 20, textAlign: 'left' }}>
                  <p style={{ fontSize: '0.78rem', color: '#065f46', fontFamily: 'Lato, sans-serif', margin: 0, lineHeight: 1.5 }}>
                    <strong>Pasos a seguir:</strong><br/>
                    1. Acude a la oficina de administración<br/>
                    2. Identifícate con tu credencial o nombre completo<br/>
                    3. El administrador restablecerá tu contraseña
                  </p>
                </div>
                <button onClick={cerrarRecuperar} className="btn-primario" style={{ padding: '10px 24px', fontSize: '0.875rem' }}>
                  Entendido
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
