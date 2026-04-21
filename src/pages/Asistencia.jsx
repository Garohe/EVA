import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import Sidebar from '../components/Sidebar'

export default function Asistencia() {
  const [alumnos, setAlumnos] = useState([])
  const [grupos, setGrupos] = useState([])
  const [grupSel, setGrupSel] = useState('')
  const [fecha, setFecha] = useState(new Date().toISOString().split('T')[0])
  const [asistencias, setAsistencias] = useState({})
  const [guardando, setGuardando] = useState(false)
  const [mensaje, setMensaje] = useState({ texto: '', tipo: '' })

  useEffect(() => { cargarGrupos() }, [])
  useEffect(() => { if (alumnos.length > 0) cargarAsistenciasDia() }, [fecha, alumnos])

  const cargarGrupos = async () => {
    const { data } = await supabase.from('grupo').select('*').order('nombre_grupo')
    setGrupos(data || [])
  }

  const cargarAlumnos = async (idGrupo) => {
    const query = supabase.from('alumno').select('*').order('apellido')
    if (idGrupo) query.eq('id_grupo', idGrupo)
    const { data } = await query
    setAlumnos(data || [])
    const mapa = {}
    ;(data || []).forEach(a => { mapa[a.id_alumno] = true })
    setAsistencias(mapa)
  }

  const cargarAsistenciasDia = async () => {
    const { data } = await supabase.from('asistencia').select('*').eq('fecha', fecha)
    if (data && data.length > 0) {
      const mapa = {}
      alumnos.forEach(a => { mapa[a.id_alumno] = true })
      data.forEach(a => { mapa[a.id_alumno] = a.presente })
      setAsistencias(mapa)
    }
  }

  const handleGrupo = (id) => {
    setGrupSel(id)
    cargarAlumnos(id)
  }

  const toggleAsistencia = (id) => setAsistencias(prev => ({ ...prev, [id]: !prev[id] }))

  const marcarTodos = (valor) => {
    const mapa = {}
    alumnos.forEach(a => { mapa[a.id_alumno] = valor })
    setAsistencias(mapa)
  }

  const guardar = async () => {
    if (alumnos.length === 0) { setMensaje({ texto: 'No hay alumnos para registrar.', tipo: 'error' }); return }
    setGuardando(true)
    const registros = alumnos.map((a, i) => ({
      id_asistencia: Date.now() + i,
      id_alumno: a.id_alumno,
      fecha,
      presente: asistencias[a.id_alumno] ?? true,
    }))
    const { error } = await supabase.from('asistencia').upsert(registros)
    setGuardando(false)
    if (error) {
      setMensaje({ texto: 'Error al guardar: ' + error.message, tipo: 'error' })
    } else {
      setMensaje({ texto: `Asistencia guardada para ${alumnos.length} alumnos.`, tipo: 'ok' })
      setTimeout(() => setMensaje({ texto: '', tipo: '' }), 3000)
    }
  }

  const presentes = Object.values(asistencias).filter(Boolean).length
  const ausentes = alumnos.length - presentes
  const pct = alumnos.length > 0 ? ((presentes / alumnos.length) * 100).toFixed(0) : 0

  return (
    <div className="flex min-h-screen" style={{ background: '#faf7f6' }}>
      <Sidebar />
      <main className="flex-1 p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">Lista de Asistencia</h2>
            <p className="text-gray-500 text-sm mt-0.5">Registro diario de asistencia</p>
          </div>
          <button onClick={guardar} disabled={guardando || alumnos.length === 0}
            className="flex items-center gap-2 bg-[#8B3A2A] hover:bg-[#6B2D1F] text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition disabled:opacity-50 shadow-sm shadow-red-900/10">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
            {guardando ? 'Guardando...' : 'Guardar Asistencia'}
          </button>
        </div>

        {/* Filtros */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 mb-5 flex items-center gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Fecha</label>
            <input type="date" value={fecha} onChange={e => setFecha(e.target.value)}
              className="border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#8B3A2A]" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Grupo</label>
            <select value={grupSel} onChange={e => handleGrupo(e.target.value)}
              className="border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#8B3A2A] bg-white min-w-[160px]">
              <option value="">Todos los grupos</option>
              {grupos.map(g => <option key={g.id_grupo} value={g.id_grupo}>{g.nombre_grupo}</option>)}
            </select>
          </div>
          {alumnos.length > 0 && (
            <div className="flex items-end gap-2 ml-auto">
              <button onClick={() => marcarTodos(true)}
                className="px-3 py-2 text-xs font-semibold text-green-700 bg-green-50 hover:bg-green-100 rounded-xl transition">
                Marcar todos presentes
              </button>
              <button onClick={() => marcarTodos(false)}
                className="px-3 py-2 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 rounded-xl transition">
                Marcar todos ausentes
              </button>
            </div>
          )}
        </div>

        {mensaje.texto && (
          <div className={`mb-4 rounded-xl px-4 py-3 text-sm ${mensaje.tipo === 'ok' ? 'bg-green-50 border border-green-200 text-green-700' : 'bg-red-50 border border-red-200 text-red-700'}`}>
            {mensaje.texto}
          </div>
        )}

        {/* Stats */}
        {alumnos.length > 0 && (
          <div className="grid grid-cols-3 gap-3 mb-5">
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
                <span className="text-green-600 font-bold text-sm">{presentes}</span>
              </div>
              <div><p className="text-xs text-gray-500">Presentes</p><p className="text-sm font-semibold text-gray-700">{pct}%</p></div>
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
                <span className="text-red-600 font-bold text-sm">{ausentes}</span>
              </div>
              <div><p className="text-xs text-gray-500">Ausentes</p><p className="text-sm font-semibold text-gray-700">{100 - Number(pct)}%</p></div>
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#fdf2f0] flex items-center justify-center">
                <span className="text-[#8B3A2A] font-bold text-sm">{alumnos.length}</span>
              </div>
              <div><p className="text-xs text-gray-500">Total alumnos</p><p className="text-sm font-semibold text-gray-700">en lista</p></div>
            </div>
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          {alumnos.length === 0 ? (
            <div className="py-16 text-center">
              <p className="text-gray-300 text-lg mb-2">👥</p>
              <p className="text-gray-400 text-sm">Selecciona un grupo para ver la lista</p>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  <th className="px-5 py-3">N° Control</th>
                  <th className="px-5 py-3">Nombre</th>
                  <th className="px-5 py-3">Apellido</th>
                  <th className="px-5 py-3 text-center">Presente</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {alumnos.map(a => {
                  const presente = asistencias[a.id_alumno] ?? true
                  return (
                    <tr key={a.id_alumno} onClick={() => toggleAsistencia(a.id_alumno)}
                      className={`cursor-pointer transition ${presente ? 'hover:bg-green-50' : 'bg-red-50/40 hover:bg-red-50'}`}>
                      <td className="px-5 py-3 font-mono text-gray-600">{a.id_alumno}</td>
                      <td className="px-5 py-3 font-medium text-gray-800">{a.nombre}</td>
                      <td className="px-5 py-3 text-gray-700">{a.apellido}</td>
                      <td className="px-5 py-3 text-center">
                        <div className={`w-7 h-7 rounded-full mx-auto flex items-center justify-center transition ${presente ? 'bg-green-500' : 'bg-red-400'}`}>
                          {presente
                            ? <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                            : <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" /></svg>
                          }
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </div>
  )
}
