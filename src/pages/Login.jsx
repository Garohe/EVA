import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

const MAX_INTENTOS = 5

export default function Login() {
  const [numeroControl, setNumeroControl] = useState('')
  const [contrasena, setContrasena] = useState('')
  const [error, setError] = useState('')
  const [intentos, setIntentos] = useState(0)
  const [bloqueado, setBloqueado] = useState(false)
  const [cargando, setCargando] = useState(false)
  const [mostrarPass, setMostrarPass] = useState(false)
  const navigate = useNavigate()
  const { login } = useAuth()

  const validarContrasena = (pass) => /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(pass)

  const handleLogin = async (e) => {
    e.preventDefault()
    setError('')
    if (bloqueado) { setError('Cuenta bloqueada temporalmente. Intenta en 5 minutos.'); return }
    if (!validarContrasena(contrasena)) {
      setError('La contraseña debe tener mínimo 8 caracteres, una mayúscula, una minúscula y un número.')
      return
    }
    setCargando(true)
    const { data, error: dbError } = await supabase
      .from('usuario')
      .select('*, rol(nombre_rol)')
      .eq('id_usuario', numeroControl)
      .eq('contrasena', contrasena)
      .single()
    setCargando(false)
    if (dbError || !data) {
      const nuevos = intentos + 1
      setIntentos(nuevos)
      if (nuevos >= MAX_INTENTOS) {
        setBloqueado(true)
        setError('Demasiados intentos fallidos. Cuenta bloqueada 5 minutos.')
        setTimeout(() => { setBloqueado(false); setIntentos(0) }, 5 * 60 * 1000)
      } else {
        setError(`Número de control o contraseña incorrectos. (${nuevos}/${MAX_INTENTOS} intentos)`)
      }
      return
    }
    login(data)
    navigate('/dashboard')
  }

  return (
    <div className="min-h-screen flex patron-textil" style={{ minHeight: '100vh' }}>

      {/* ── Panel izquierdo — Hero institucional ── */}
      <div className="hidden lg:flex flex-col justify-between w-2/5 px-14 py-14 relative overflow-hidden">
        {/* Ornamento geométrico fondo */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-20 right-10 w-64 h-64 rounded-full opacity-10"
            style={{ background: 'radial-gradient(circle, var(--dorado), transparent 70%)' }} />
          <div className="absolute bottom-32 left-6 w-48 h-48 rounded-full opacity-8"
            style={{ background: 'radial-gradient(circle, var(--dorado), transparent 70%)' }} />
        </div>

        {/* Logo y nombre */}
        <div className="relative anim-fade-in-up">
          <div className="flex items-center gap-4 mb-12">
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center shrink-0"
              style={{ background: 'var(--dorado)', boxShadow: '0 4px 18px rgba(201,150,59,0.45)' }}
            >
              <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
              </svg>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--dorado)', fontFamily: 'Lato, sans-serif' }}>
                Sistema Académico
              </p>
              <p className="text-lg font-bold text-white leading-tight" style={{ fontFamily: 'Playfair Display, Georgia, serif' }}>
                EVA
              </p>
            </div>
          </div>

          {/* Nombre de la escuela */}
          <div className="mb-8">
            <h1
              className="text-4xl font-bold text-white leading-tight mb-3"
              style={{ fontFamily: 'Playfair Display, Georgia, serif', lineHeight: 1.2 }}
            >
              Escuela Secundaria Técnica
            </h1>
            <div className="flex items-center gap-3 mb-4">
              <span className="linea-dorada" />
              <p className="text-2xl font-bold" style={{ color: 'var(--dorado)', fontFamily: 'Playfair Display, Georgia, serif' }}>
                No. 34
              </p>
              <span className="linea-dorada" />
            </div>
            <p className="text-base" style={{ color: 'rgba(255,255,255,0.6)', fontFamily: 'Lato, sans-serif', fontStyle: 'italic' }}>
              Zaachila, Oaxaca
            </p>
          </div>

          {/* Descripción */}
          <p className="text-sm leading-relaxed anim-fade-in-up anim-delay-2" style={{ color: 'rgba(255,255,255,0.50)', fontFamily: 'Lato, sans-serif', maxWidth: '320px' }}>
            Plataforma de gestión académica integral para el seguimiento de alumnos, calificaciones y asistencia.
          </p>
        </div>

        {/* Pie del hero */}
        <p className="relative text-xs" style={{ color: 'rgba(255,255,255,0.25)', fontFamily: 'Lato, sans-serif' }}>
          © {new Date().getFullYear()} Escuela Secundaria Técnica No. 34 · Zaachila, Oaxaca
        </p>
      </div>

      {/* ── Panel derecho — Formulario ── */}
      <div className="flex-1 flex items-center justify-center px-6 py-12"
        style={{ background: 'rgba(253,250,245,0.97)' }}>
        <div className="w-full max-w-sm anim-fade-in-up">

          {/* Cabecera móvil (solo visible en mobile) */}
          <div className="lg:hidden text-center mb-8">
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4"
              style={{ background: 'var(--verde-oscuro)', boxShadow: '0 4px 14px rgba(27,67,50,0.3)' }}
            >
              <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
              </svg>
            </div>
            <h1 className="text-xl font-bold" style={{ color: 'var(--verde-oscuro)', fontFamily: 'Playfair Display, Georgia, serif' }}>
              Escuela Secundaria Técnica No. 34
            </h1>
            <p className="text-sm mt-1" style={{ color: 'var(--texto-3)', fontFamily: 'Lato, sans-serif' }}>Zaachila, Oaxaca</p>
          </div>

          {/* Tarjeta de acceso */}
          <div style={{
            background: 'var(--blanco)',
            borderRadius: '20px',
            boxShadow: '0 8px 40px rgba(27,67,50,0.12)',
            border: '1px solid var(--crema-borde)',
            overflow: 'hidden',
          }}>
            {/* Franja dorada superior */}
            <div style={{ height: '4px', background: 'linear-gradient(to right, var(--verde-oscuro), var(--dorado), var(--verde-oscuro))' }} />

            <div className="px-8 py-8">
              <div className="mb-7">
                <h2 className="text-xl font-bold" style={{ color: 'var(--verde-oscuro)', fontFamily: 'Playfair Display, Georgia, serif' }}>
                  Iniciar Sesión
                </h2>
                <p className="text-sm mt-1" style={{ color: 'var(--texto-3)', fontFamily: 'Lato, sans-serif' }}>
                  Ingresa con tus credenciales institucionales
                </p>
              </div>

              <form onSubmit={handleLogin} className="flex flex-col gap-4">
                <div>
                  <label className="block text-xs font-bold mb-1.5 uppercase tracking-wide" style={{ color: 'var(--texto-2)', fontFamily: 'Lato, sans-serif' }}>
                    Número de Control
                  </label>
                  <input
                    type="text"
                    placeholder="Ingrese su número de control"
                    value={numeroControl}
                    onChange={e => setNumeroControl(e.target.value)}
                    disabled={bloqueado}
                    className="input-institucional w-full px-4 py-3 text-sm disabled:bg-gray-50"
                    onFocus={e => { e.target.style.borderColor = 'var(--verde-medio)'; e.target.style.boxShadow = '0 0 0 3px rgba(45,106,79,0.10)' }}
                    onBlur={e => { e.target.style.borderColor = 'var(--crema-borde)'; e.target.style.boxShadow = 'none' }}
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1.5 uppercase tracking-wide" style={{ color: 'var(--texto-2)', fontFamily: 'Lato, sans-serif' }}>
                    Contraseña
                  </label>
                  <div className="relative">
                    <input
                      type={mostrarPass ? 'text' : 'password'}
                      placeholder="Ingrese su contraseña"
                      value={contrasena}
                      onChange={e => setContrasena(e.target.value)}
                      disabled={bloqueado}
                      className="input-institucional w-full px-4 py-3 pr-11 text-sm disabled:bg-gray-50"
                      onFocus={e => { e.target.style.borderColor = 'var(--verde-medio)'; e.target.style.boxShadow = '0 0 0 3px rgba(45,106,79,0.10)' }}
                      onBlur={e => { e.target.style.borderColor = 'var(--crema-borde)'; e.target.style.boxShadow = 'none' }}
                      required
                    />
                    <button type="button" onClick={() => setMostrarPass(!mostrarPass)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 transition"
                      style={{ color: 'var(--texto-3)' }}
                      onMouseEnter={e => e.currentTarget.style.color = 'var(--verde-medio)'}
                      onMouseLeave={e => e.currentTarget.style.color = 'var(--texto-3)'}
                    >
                      {mostrarPass
                        ? <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /></svg>
                        : <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                      }
                    </button>
                  </div>
                </div>

                {error && (
                  <div className="rounded-xl px-4 py-3 text-xs leading-relaxed flex items-start gap-2"
                    style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626' }}>
                    <svg className="w-4 h-4 mt-0.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={cargando || bloqueado}
                  className="btn-primario w-full py-3.5 text-sm flex items-center justify-center gap-2 mt-1"
                >
                  {cargando && (
                    <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                  )}
                  {cargando ? 'Verificando...' : 'Iniciar Sesión'}
                </button>

                <div className="flex items-center justify-between pt-1">
                  <button type="button"
                    className="text-xs transition hover:underline"
                    style={{ color: 'var(--verde-medio)', fontFamily: 'Lato, sans-serif' }}
                    onMouseEnter={e => e.currentTarget.style.color = 'var(--dorado)'}
                    onMouseLeave={e => e.currentTarget.style.color = 'var(--verde-medio)'}
                  >
                    ¿Olvidaste tu contraseña?
                  </button>
                  {intentos > 0 && !bloqueado && (
                    <span className="text-xs" style={{ color: 'var(--texto-3)' }}>{intentos}/{MAX_INTENTOS} intentos</span>
                  )}
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
