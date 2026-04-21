import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import Sidebar from '../components/Sidebar'

const vacio = { id_alumno: '', nombre: '', apellido: '', fecha_nacimiento: '', direccion: '', id_grupo: '' }

export default function Alumnos() {
  const [alumnos, setAlumnos] = useState([])
  const [grupos, setGrupos] = useState([])
  const [busqueda, setBusqueda] = useState('')
  const [form, setForm] = useState(vacio)
  const [editando, setEditando] = useState(false)
  const [modal, setModal] = useState(false)
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)

  useEffect(() => { cargarTodo() }, [])

  const cargarTodo = async () => {
    const [alumnosRes, gruposRes] = await Promise.all([
      supabase.from('alumno').select('*, grupo(nombre_grupo)').order('apellido'),
      supabase.from('grupo').select('*'),
    ])
    setAlumnos(alumnosRes.data || [])
    setGrupos(gruposRes.data || [])
  }

  const alumnosFiltrados = alumnos.filter(a =>
    `${a.nombre} ${a.apellido}`.toLowerCase().includes(busqueda.toLowerCase())
  )

  const abrirNuevo = () => { setForm(vacio); setEditando(false); setError(''); setModal(true) }
  const abrirEditar = (a) => { setForm({ ...a, id_grupo: a.id_grupo || '' }); setEditando(true); setError(''); setModal(true) }

  const guardar = async (e) => {
    e.preventDefault(); setError('')
    if (!form.id_alumno || !form.nombre || !form.apellido) { setError('N° de control, nombre y apellido son obligatorios.'); return }
    setCargando(true)
    if (editando) {
      const { error: err } = await supabase.from('alumno')
        .update({ nombre: form.nombre, apellido: form.apellido, fecha_nacimiento: form.fecha_nacimiento || null, direccion: form.direccion || null, id_grupo: form.id_grupo || null })
        .eq('id_alumno', form.id_alumno)
      if (err) { setError('Error: ' + err.message); setCargando(false); return }
    } else {
      const { error: err } = await supabase.from('alumno').insert([{
        id_alumno: Number(form.id_alumno), nombre: form.nombre, apellido: form.apellido,
        fecha_nacimiento: form.fecha_nacimiento || null, direccion: form.direccion || null, id_grupo: form.id_grupo || null
      }])
      if (err) { setError('Error: ' + err.message); setCargando(false); return }
    }
    setCargando(false); setModal(false); cargarTodo()
  }

  const eliminar = async (id) => {
    if (!confirm('¿Eliminar este alumno?')) return
    await supabase.from('alumno').delete().eq('id_alumno', id)
    cargarTodo()
  }

  return (
    <div className="flex min-h-screen" style={{ background: '#faf7f6' }}>
      <Sidebar />
      <main className="flex-1 p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">Gestión de Alumnos</h2>
            <p className="text-gray-500 text-sm mt-0.5">Alta, edición y baja de estudiantes</p>
          </div>
          <button onClick={abrirNuevo}
            className="flex items-center gap-2 bg-[#8B3A2A] hover:bg-[#6B2D1F] text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition shadow-sm shadow-red-900/10">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
            Nuevo Alumno
          </button>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-3">
            <div className="relative flex-1 max-w-xs">
              <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input type="text" placeholder="Buscar por nombre..." value={busqueda}
                onChange={e => setBusqueda(e.target.value)}
                className="pl-9 pr-4 py-2 border border-gray-200 rounded-xl text-sm w-full focus:outline-none focus:ring-2 focus:ring-red-800" />
            </div>
            <span className="text-sm text-gray-400">{alumnosFiltrados.length} alumnos</span>
          </div>

          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                <th className="px-5 py-3">N° Control</th>
                <th className="px-5 py-3">Nombre</th>
                <th className="px-5 py-3">Apellido</th>
                <th className="px-5 py-3">Grupo</th>
                <th className="px-5 py-3">Dirección</th>
                <th className="px-5 py-3">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {alumnosFiltrados.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-12 text-gray-400">No hay alumnos registrados.</td></tr>
              ) : (
                alumnosFiltrados.map(a => (
                  <tr key={a.id_alumno} className="hover:bg-gray-50 transition">
                    <td className="px-5 py-3 font-mono text-gray-600">{a.id_alumno}</td>
                    <td className="px-5 py-3 font-medium text-gray-800">{a.nombre}</td>
                    <td className="px-5 py-3 text-gray-700">{a.apellido}</td>
                    <td className="px-5 py-3">
                      {a.grupo?.nombre_grupo
                        ? <span className="bg-[#fdf2f0] text-[#8B3A2A] px-2.5 py-0.5 rounded-full text-xs font-semibold">{a.grupo.nombre_grupo}</span>
                        : <span className="text-gray-300">—</span>}
                    </td>
                    <td className="px-5 py-3 text-gray-500 max-w-xs truncate">{a.direccion || '—'}</td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <button onClick={() => abrirEditar(a)} className="hover:underline" style={{ color: '#8B3A2A' }} font-medium text-xs transition">Editar</button>
                        <button onClick={() => eliminar(a.id_alumno)} className="text-red-500 hover:text-red-700 font-medium text-xs transition">Eliminar</button>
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
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
              <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between">
                <h3 className="text-lg font-bold text-gray-800">{editando ? 'Editar Alumno' : 'Nuevo Alumno'}</h3>
                <button onClick={() => setModal(false)} className="text-gray-400 hover:text-gray-600">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              </div>
              <form onSubmit={guardar} className="px-6 py-5 flex flex-col gap-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2">
                    <label className="block text-xs font-semibold text-gray-500 mb-1">N° de Control *</label>
                    <input type="number" value={form.id_alumno} onChange={e => setForm({...form, id_alumno: e.target.value})}
                      disabled={editando} placeholder="Número de control único"
                      className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-800 disabled:bg-gray-50" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">Nombre *</label>
                    <input type="text" value={form.nombre} onChange={e => setForm({...form, nombre: e.target.value})} placeholder="Nombre(s)"
                      className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-800" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">Apellido *</label>
                    <input type="text" value={form.apellido} onChange={e => setForm({...form, apellido: e.target.value})} placeholder="Apellido(s)"
                      className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-800" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Fecha de Nacimiento</label>
                  <input type="date" value={form.fecha_nacimiento} onChange={e => setForm({...form, fecha_nacimiento: e.target.value})}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-800" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Dirección</label>
                  <input type="text" value={form.direccion} onChange={e => setForm({...form, direccion: e.target.value})} placeholder="Calle, Colonia, Municipio"
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-800" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Grupo</label>
                  <select value={form.id_grupo} onChange={e => setForm({...form, id_grupo: e.target.value})}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-800 bg-white">
                    <option value="">Sin grupo</option>
                    {grupos.map(g => <option key={g.id_grupo} value={g.id_grupo}>{g.nombre_grupo}</option>)}
                  </select>
                </div>
                {error && <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-red-600 text-sm">{error}</div>}
                <div className="flex gap-3 pt-1">
                  <button type="submit" disabled={cargando}
                    className="flex-1 bg-[#8B3A2A] hover:bg-[#6B2D1F] text-white py-2.5 rounded-xl text-sm font-semibold transition disabled:opacity-50">
                    {cargando ? 'Guardando...' : editando ? 'Actualizar' : 'Guardar'}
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
