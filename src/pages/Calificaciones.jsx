import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import Sidebar from '../components/Sidebar'

export default function Calificaciones() {
  const [alumnos, setAlumnos] = useState([])
  const [materias, setMaterias] = useState([])
  const [calificaciones, setCalificaciones] = useState([])
  const [alumnoSel, setAlumnoSel] = useState('')
  const [materiaSel, setMateriaSel] = useState('')
  const [periodo, setPeriodo] = useState('1er Bimestre')
  const [calificacion, setCalificacion] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [error, setError] = useState('')

  const periodos = ['1er Bimestre', '2do Bimestre', '3er Bimestre', '4to Bimestre', '5to Bimestre']

  useEffect(() => {
    cargarDatos()
  }, [])

  const cargarDatos = async () => {
    const [alumnosRes, materiasRes, calsRes] = await Promise.all([
      supabase.from('alumno').select('*').order('apellido'),
      supabase.from('materia').select('*'),
      supabase.from('calificacion').select('*, alumno(nombre,apellido), materia(nombre_materia)').order('id_calificacion', { ascending: false }),
    ])
    setAlumnos(alumnosRes.data || [])
    setMaterias(materiasRes.data || [])
    setCalificaciones(calsRes.data || [])
  }

  const guardar = async (e) => {
    e.preventDefault()
    setError('')
    setMensaje('')

    const cal = Number(calificacion)
    if (!alumnoSel || !materiaSel || !periodo) { setError('Todos los campos son obligatorios.'); return }
    if (isNaN(cal) || cal < 0 || cal > 10) { setError('La calificación debe ser un número entre 0 y 10.'); return }

    const { error: err } = await supabase.from('calificacion').insert([{
      id_calificacion: Date.now(),
      id_alumno: Number(alumnoSel),
      id_materia: Number(materiaSel),
      calificacion: cal,
      periodo,
    }])

    if (err) { setError('Error al guardar: ' + err.message); return }

    setMensaje('Calificación guardada.')
    setCalificacion('')
    setTimeout(() => setMensaje(''), 3000)
    cargarDatos()
  }

  const eliminar = async (id) => {
    if (!confirm('¿Eliminar esta calificación?')) return
    await supabase.from('calificacion').delete().eq('id_calificacion', id)
    cargarDatos()
  }

  const colorCal = (c) => {
    if (c >= 8) return 'text-green-600 font-semibold'
    if (c >= 6) return 'text-yellow-500 font-semibold'
    return 'text-red-500 font-semibold'
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 p-6" style={{ background: '#faf7f6' }}>
        <h2 className="text-xl font-bold text-gray-800 mb-6">Captura de Calificaciones</h2>

        <div className="bg-white rounded-xl shadow-sm p-5 mb-6">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Nueva Calificación</h3>
          <form onSubmit={guardar} className="grid grid-cols-2 gap-3">
            <select value={alumnoSel} onChange={e => setAlumnoSel(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#8B3A2A]">
              <option value="">Selecciona alumno</option>
              {alumnos.map(a => <option key={a.id_alumno} value={a.id_alumno}>{a.nombre} {a.apellido}</option>)}
            </select>

            <select value={materiaSel} onChange={e => setMateriaSel(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#8B3A2A]">
              <option value="">Selecciona materia</option>
              {materias.map(m => <option key={m.id_materia} value={m.id_materia}>{m.nombre_materia}</option>)}
            </select>

            <select value={periodo} onChange={e => setPeriodo(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#8B3A2A]">
              {periodos.map(p => <option key={p} value={p}>{p}</option>)}
            </select>

            <input type="number" min="0" max="10" step="0.1"
              placeholder="Calificación (0-10)"
              value={calificacion}
              onChange={e => setCalificacion(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#8B3A2A]"
            />

            {error && <p className="col-span-2 text-red-500 text-xs">{error}</p>}
            {mensaje && <p className="col-span-2 text-green-600 text-xs">{mensaje}</p>}

            <button type="submit"
              className="col-span-2 bg-[#8B3A2A] hover:bg-[#6B2D1F] text-white py-2 rounded-lg text-sm font-medium transition">
              Guardar Calificación
            </button>
          </form>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Historial de Calificaciones</h3>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500 border-b">
                <th className="pb-2">Alumno</th>
                <th className="pb-2">Materia</th>
                <th className="pb-2">Periodo</th>
                <th className="pb-2">Calificación</th>
                <th className="pb-2">Acción</th>
              </tr>
            </thead>
            <tbody>
              {calificaciones.length === 0 ? (
                <tr><td colSpan={5} className="text-center py-6 text-gray-400">Sin calificaciones registradas.</td></tr>
              ) : (
                calificaciones.map(c => (
                  <tr key={c.id_calificacion} className="border-b last:border-0 hover:bg-gray-50">
                    <td className="py-2">{c.alumno?.nombre} {c.alumno?.apellido}</td>
                    <td className="py-2">{c.materia?.nombre_materia}</td>
                    <td className="py-2">{c.periodo}</td>
                    <td className={`py-2 ${colorCal(c.calificacion)}`}>{c.calificacion}</td>
                    <td className="py-2">
                      <button onClick={() => eliminar(c.id_calificacion)} className="text-red-500 hover:underline text-xs">Eliminar</button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  )
}
