import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import Sidebar from '../components/Sidebar'

const vacio = { id_usuario: '', nombre: '', apellido: '', correo: '', contrasena: '', id_rol: '' }

const validarContrasena = (pass) => /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(pass)
const validarCorreo = (correo) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)

const Badge = ({ texto }) => {
  const colores = {
    'Administrador': 'bg-purple-100 text-purple-700',
    'Docente': 'bg-[#fdf2f0] text-[#8B3A2A]',
    'Estudiante': 'bg-green-100 text-green-700',
    'Padre/Tutor': 'bg-orange-100 text-orange-700',
  }
  return (
    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${colores[texto] || 'bg-gray-100 text-gray-600'}`}>
      {texto}
    </span>
  )
}

export default function Usuarios() {
  const [usuarios, setUsuarios] = useState([])
  const [roles, setRoles] = useState([])
  const [busqueda, setBusqueda] = useState('')
  const [form, setForm] = useState(vacio)
  const [editando, setEditando] = useState(false)
  const [modal, setModal] = useState(false)
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)
  const [mostrarPass, setMostrarPass] = useState(false)

  useEffect(() => { cargarTodo() }, [])

  const cargarTodo = async () => {
    const [usrRes, rolRes] = await Promise.all([
      supabase.from('usuario').select('*, rol(nombre_rol)').order('apellido'),
      supabase.from('rol').select('*'),
    ])
    setUsuarios(usrRes.data || [])
    setRoles(rolRes.data || [])
  }

  const usuariosFiltrados = usuarios.filter(u =>
    `${u.nombre} ${u.apellido} ${u.correo}`.toLowerCase().includes(busqueda.toLowerCase())
  )

  const abrirNuevo = () => { setForm(vacio); setEditando(false); setError(''); setModal(true); setMostrarPass(false) }
  const abrirEditar = (u) => { setForm({ ...u, contrasena: '', id_rol: u.id_rol || '' }); setEditando(true); setError(''); setModal(true); setMostrarPass(false) }

  const guardar = async (e) => {
    e.preventDefault()
    setError('')

    if (!form.id_usuario || !form.nombre || !form.apellido || !form.id_rol) {
      setError('ID, nombre, apellido y rol son obligatorios.'); return
    }
    if (!validarCorreo(form.correo)) {
      setError('El correo no tiene un formato válido.'); return
    }
    if (!editando && !validarContrasena(form.contrasena)) {
      setError('La contraseña debe tener mínimo 8 caracteres, mayúscula, minúscula y número.'); return
    }
    if (editando && form.contrasena && !validarContrasena(form.contrasena)) {
      setError('La contraseña nueva debe tener mínimo 8 caracteres, mayúscula, minúscula y número.'); return
    }

    setCargando(true)
    if (editando) {
      const update = { nombre: form.nombre, apellido: form.apellido, correo: form.correo, id_rol: Number(form.id_rol) }
      if (form.contrasena) update.contrasena = form.contrasena
      const { error: err } = await supabase.from('usuario').update(update).eq('id_usuario', form.id_usuario)
      if (err) { setError('Error: ' + err.message); setCargando(false); return }
    } else {
      const { error: err } = await supabase.from('usuario').insert([{
        id_usuario: Number(form.id_usuario),
        nombre: form.nombre,
        apellido: form.apellido,
        correo: form.correo,
        contrasena: form.contrasena,
        id_rol: Number(form.id_rol),
      }])
      if (err) { setError('Error: ' + err.message); setCargando(false); return }

      // Si el rol es docente, crear registro en docente
      const rolNombre = roles.find(r => r.id_rol === Number(form.id_rol))?.nombre_rol
      if (rolNombre === 'Docente') {
        await supabase.from('docente').insert([{ id_docente: Number(form.id_usuario), id_usuario: Number(form.id_usuario) }])
      }
      if (rolNombre === 'Administrador') {
        await supabase.from('administrador').insert([{ id_admin: Number(form.id_usuario), id_usuario: Number(form.id_usuario) }])
      }
    }
    setCargando(false)
    setModal(false)
    cargarTodo()
  }

  const eliminar = async (id) => {
    if (!confirm('¿Seguro que deseas eliminar este usuario?')) return
    await supabase.from('usuario').delete().eq('id_usuario', id)
    cargarTodo()
  }

  return (
    <div className="flex min-h-screen" style={{ background: '#faf7f6' }}>
      <Sidebar />
      <main className="flex-1 p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">Gestión de Usuarios</h2>
            <p className="text-gray-500 text-sm mt-0.5">Alta, edición y baja de usuarios del sistema</p>
          </div>
          <button
            onClick={abrirNuevo}
            className="flex items-center gap-2 bg-[#8B3A2A] hover:bg-[#6B2D1F] text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition shadow-sm shadow-red-900/10"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Nuevo Usuario
          </button>
        </div>

        {/* Stats por rol */}
        <div className="grid grid-cols-4 gap-3 mb-6">
          {['Administrador','Docente','Estudiante','Padre/Tutor'].map(r => (
            <div key={r} className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
              <p className="text-xs text-gray-500 mb-1">{r}s</p>
              <p className="text-2xl font-bold text-gray-800">
                {usuarios.filter(u => u.rol?.nombre_rol === r).length}
              </p>
            </div>
          ))}
        </div>

        {/* Tabla */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-3">
            <div className="relative flex-1 max-w-xs">
              <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                placeholder="Buscar usuario..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                className="pl-9 pr-4 py-2 border border-gray-200 rounded-xl text-sm w-full focus:outline-none focus:ring-2 focus:ring-red-800"
              />
            </div>
            <span className="text-sm text-gray-400">{usuariosFiltrados.length} usuarios</span>
          </div>

          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                <th className="px-5 py-3">ID</th>
                <th className="px-5 py-3">Nombre</th>
                <th className="px-5 py-3">Correo</th>
                <th className="px-5 py-3">Rol</th>
                <th className="px-5 py-3">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {usuariosFiltrados.length === 0 ? (
                <tr><td colSpan={5} className="text-center py-12 text-gray-400">No hay usuarios registrados.</td></tr>
              ) : (
                usuariosFiltrados.map(u => (
                  <tr key={u.id_usuario} className="hover:bg-gray-50 transition">
                    <td className="px-5 py-3 font-mono text-gray-600">{u.id_usuario}</td>
                    <td className="px-5 py-3 font-medium text-gray-800">{u.nombre} {u.apellido}</td>
                    <td className="px-5 py-3 text-gray-500">{u.correo}</td>
                    <td className="px-5 py-3"><Badge texto={u.rol?.nombre_rol} /></td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <button onClick={() => abrirEditar(u)} className="hover:underline" style={{ color: '#8B3A2A' }} font-medium text-xs transition">Editar</button>
                        <button onClick={() => eliminar(u.id_usuario)} className="text-red-500 hover:text-red-700 font-medium text-xs transition">Eliminar</button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Modal */}
        {modal && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg">
              <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between">
                <h3 className="text-lg font-bold text-gray-800">{editando ? 'Editar Usuario' : 'Nuevo Usuario'}</h3>
                <button onClick={() => setModal(false)} className="text-gray-400 hover:text-gray-600">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <form onSubmit={guardar} className="px-6 py-5 flex flex-col gap-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">ID / N° Control *</label>
                    <input type="number" value={form.id_usuario} onChange={e => setForm({...form, id_usuario: e.target.value})}
                      disabled={editando} placeholder="Ej: 1002"
                      className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-800 disabled:bg-gray-50" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">Rol *</label>
                    <select value={form.id_rol} onChange={e => setForm({...form, id_rol: e.target.value})}
                      className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-800 bg-white">
                      <option value="">Selecciona rol</option>
                      {roles.map(r => <option key={r.id_rol} value={r.id_rol}>{r.nombre_rol}</option>)}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">Nombre *</label>
                    <input type="text" value={form.nombre} onChange={e => setForm({...form, nombre: e.target.value})}
                      placeholder="Nombre(s)"
                      className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-800" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">Apellido *</label>
                    <input type="text" value={form.apellido} onChange={e => setForm({...form, apellido: e.target.value})}
                      placeholder="Apellido(s)"
                      className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-800" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Correo Institucional *</label>
                  <input type="email" value={form.correo} onChange={e => setForm({...form, correo: e.target.value})}
                    placeholder="usuario@est34.edu.mx"
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-800" />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">
                    Contraseña {editando ? '(dejar vacío para no cambiar)' : '*'}
                  </label>
                  <div className="relative">
                    <input type={mostrarPass ? 'text' : 'password'} value={form.contrasena}
                      onChange={e => setForm({...form, contrasena: e.target.value})}
                      placeholder="Mín. 8 chars, mayúscula, minúscula y número"
                      className="w-full border border-gray-200 rounded-xl px-3 py-2.5 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-red-800" />
                    <button type="button" onClick={() => setMostrarPass(!mostrarPass)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                      {mostrarPass
                        ? <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /></svg>
                        : <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                      }
                    </button>
                  </div>
                </div>

                {error && (
                  <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-red-600 text-sm">{error}</div>
                )}

                <div className="flex gap-3 pt-1">
                  <button type="submit" disabled={cargando}
                    className="flex-1 bg-[#8B3A2A] hover:bg-[#6B2D1F] text-white py-2.5 rounded-xl text-sm font-semibold transition disabled:opacity-50">
                    {cargando ? 'Guardando...' : editando ? 'Actualizar' : 'Crear Usuario'}
                  </button>
                  <button type="button" onClick={() => setModal(false)}
                    className="flex-1 border border-gray-200 hover:bg-gray-50 py-2.5 rounded-xl text-sm font-medium transition">
                    Cancelar
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
