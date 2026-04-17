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
    <div
      className="min-h-screen flex items-center justify-center relative"
      style={{
        background: 'linear-gradient(135deg, #0f172a 0%, #1e3a5f 50%, #1a56a0 100%)',
      }}
    >
      {/* Decoración de fondo */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-blue-600/10 blur-3xl" />
        <div className="absolute -bottom-32 -right-32 w-96 h-96 rounded-full bg-blue-400/10 blur-3xl" />
        <div className="absolute top-1/2 left-1/4 w-64 h-64 rounded-full bg-indigo-500/5 blur-2xl" />
      </div>

      <div className="relative w-full max-w-sm mx-4">
        {/* Card */}
        <div className="bg-white rounded-2xl shadow-2xl px-10 py-10">

          {/* Header */}
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-[#1a2744] rounded-2xl flex items-center justify-center mx-auto mb-5 shadow-lg">
              <span className="text-white font-black text-base tracking-tight">EST</span>
            </div>
            <h1 className="text-[#1a2744] text-2xl font-black tracking-tight uppercase">
              Escuela Secundaria Técnica
            </h1>
            <p className="text-gray-400 text-sm mt-1 font-medium">No. 34 — Gestión Académica</p>
          </div>

          {/* Form */}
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
                className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-800 placeholder-gray-300 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:bg-gray-50 transition"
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
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 pr-11 text-sm text-gray-800 placeholder-gray-300 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:bg-gray-50 transition"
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
              <div className="bg-red-50 border border-red-100 rounded-xl px-4 py-3 text-red-600 text-xs leading-relaxed">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={cargando || bloqueado}
              className="w-full bg-[#1a56a0] hover:bg-[#154d96] text-white font-bold py-3.5 rounded-xl text-sm tracking-widest uppercase transition shadow-lg shadow-blue-900/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-1"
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
              <button type="button" className="text-xs text-blue-500 hover:text-blue-700 hover:underline transition">
                ¿Olvidaste tu contraseña?
              </button>
              {intentos > 0 && !bloqueado && (
                <span className="text-xs text-gray-400">{intentos}/{MAX_INTENTOS} intentos</span>
              )}
            </div>
          </form>
        </div>

        <p className="text-center text-white/30 text-xs mt-5">
          © 2024 Escuela Secundaria Técnica No. 34
        </p>
      </div>
    </div>
  )
}
