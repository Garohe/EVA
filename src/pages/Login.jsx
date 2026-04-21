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
    <div className="min-h-screen flex items-center justify-center relative" style={{ background: 'linear-gradient(135deg, #2C1810 0%, #6B2D1F 50%, #8B3A2A 100%)' }}>
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full blur-3xl" style={{ background: 'rgba(139,58,42,0.2)' }} />
        <div className="absolute -bottom-32 -right-32 w-96 h-96 rounded-full blur-3xl" style={{ background: 'rgba(196,91,72,0.15)' }} />
      </div>

      <div className="relative w-full max-w-sm mx-4">
        <div className="bg-white rounded-2xl shadow-2xl px-10 py-10">
          <div className="text-center mb-8">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-5 shadow-lg" style={{ background: '#8B3A2A' }}>
              <span className="text-white font-black text-base tracking-tight">EST</span>
            </div>
            <h1 className="text-2xl font-black tracking-tight uppercase" style={{ color: '#6B2D1F' }}>
              Escuela Secundaria Técnica
            </h1>
            <p className="text-gray-400 text-sm mt-1 font-medium">No. 34 — Gestión Académica</p>
          </div>

          <form onSubmit={handleLogin} className="flex flex-col gap-5">
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1.5 uppercase tracking-wide">
                Número de Control
              </label>
              <input
                type="text"
                placeholder="Ingrese su número de control"
                value={numeroControl}
                onChange={(e) => setNumeroControl(e.target.value)}
                disabled={bloqueado}
                className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-800 placeholder-gray-300 focus:outline-none transition disabled:bg-gray-50"
                style={{ '--tw-ring-color': '#8B3A2A' }}
                onFocus={e => e.target.style.borderColor = '#8B3A2A'}
                onBlur={e => e.target.style.borderColor = '#e5e7eb'}
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1.5 uppercase tracking-wide">
                Contraseña
              </label>
              <div className="relative">
                <input
                  type={mostrarPass ? 'text' : 'password'}
                  placeholder="Ingrese su contraseña"
                  value={contrasena}
                  onChange={(e) => setContrasena(e.target.value)}
                  disabled={bloqueado}
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 pr-11 text-sm text-gray-800 placeholder-gray-300 focus:outline-none transition disabled:bg-gray-50"
                  onFocus={e => e.target.style.borderColor = '#8B3A2A'}
                  onBlur={e => e.target.style.borderColor = '#e5e7eb'}
                  required
                />
                <button
                  type="button"
                  onClick={() => setMostrarPass(!mostrarPass)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-300 hover:text-gray-500 transition"
                >
                  {mostrarPass
                    ? <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /></svg>
                    : <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                  }
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-xl px-4 py-3 text-xs leading-relaxed" style={{ background: '#fdf2f0', border: '1px solid #e8c5be', color: '#8B3A2A' }}>
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={cargando || bloqueado}
              className="w-full text-white font-bold py-3.5 rounded-xl text-sm tracking-widest uppercase transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-1"
              style={{ background: cargando || bloqueado ? '#c4a09a' : '#8B3A2A' }}
              onMouseEnter={e => { if (!cargando && !bloqueado) e.target.style.background = '#6B2D1F' }}
              onMouseLeave={e => { if (!cargando && !bloqueado) e.target.style.background = '#8B3A2A' }}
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
              <button type="button" className="text-xs hover:underline transition" style={{ color: '#8B3A2A' }}>
                ¿Olvidaste tu contraseña?
              </button>
              {intentos > 0 && !bloqueado && (
                <span className="text-xs text-gray-400">{intentos}/{MAX_INTENTOS} intentos</span>
              )}
            </div>
          </form>
        </div>

        <p className="text-center text-white/30 text-xs mt-5">
          © 2025 Escuela Secundaria Técnica No. 34
        </p>
      </div>
    </div>
  )
}
