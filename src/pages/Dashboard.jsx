import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts'
import Sidebar from '../components/Sidebar'

const COLORS = ['#8B3A2A', '#e8c5be', '#f59e0b']

const StatCard = ({ titulo, valor, subtitulo, borderColor }) => (
  <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5" style={{ borderLeft: `4px solid ${borderColor}` }}>
    <p className="text-sm text-gray-500">{titulo}</p>
    <p className="text-3xl font-bold text-gray-800 mt-1">{valor}</p>
    {subtitulo && <p className="text-xs text-gray-400 mt-0.5">{subtitulo}</p>}
  </div>
)

export default function Dashboard() {
  const { usuario } = useAuth()
  const [stats, setStats] = useState({ totalAlumnos: 0, enRiesgo: 0, tasaReprobacion: 0, totalDocentes: 0 })
  const [calificacionesPorMateria, setCalificacionesPorMateria] = useState([])
  const [asistenciaData, setAsistenciaData] = useState([])
  const [alertas, setAlertas] = useState([])
  const [cargando, setCargando] = useState(true)

  useEffect(() => { cargarDatos() }, [])

  const cargarDatos = async () => {
    setCargando(true)
    const [alumnosRes, riesgoRes, calRes, asistenciaRes, alertasRes, docentesRes] = await Promise.all([
      supabase.from('alumno').select('id_alumno', { count: 'exact' }),
      supabase.from('riesgo_academico').select('id_riesgo', { count: 'exact' }),
      supabase.from('calificacion').select('calificacion, materia(nombre_materia)'),
      supabase.from('asistencia').select('presente'),
      supabase.from('riesgo_academico').select(`id_riesgo, descripcion, fecha_detectado, alumno(nombre,apellido), tipo_riesgo(nombre), nivel_severidad(nivel)`).limit(5).order('fecha_detectado', { ascending: false }),
      supabase.from('docente').select('id_docente', { count: 'exact' }),
    ])

    const cals = calRes.data || []
    const reprobados = cals.filter(c => c.calificacion < 6).length
    const tasaReprobacion = cals.length > 0 ? ((reprobados / cals.length) * 100).toFixed(1) : 0

    const porMateria = {}
    cals.forEach(c => {
      const nombre = c.materia?.nombre_materia || 'Sin materia'
      if (!porMateria[nombre]) porMateria[nombre] = { suma: 0, count: 0 }
      porMateria[nombre].suma += Number(c.calificacion)
      porMateria[nombre].count += 1
    })
    const calData = Object.entries(porMateria).map(([name, v]) => ({
      name: name.length > 12 ? name.substring(0, 12) + '...' : name,
      promedio: Number((v.suma / v.count).toFixed(1))
    }))

    const asistencias = asistenciaRes.data || []
    const presentes = asistencias.filter(a => a.presente).length
    const ausentes = asistencias.length - presentes

    setStats({
      totalAlumnos: alumnosRes.count || 0,
      enRiesgo: riesgoRes.count || 0,
      tasaReprobacion,
      totalDocentes: docentesRes.count || 0,
    })
    setCalificacionesPorMateria(calData)
    setAsistenciaData([
      { name: 'Asistencia', value: presentes },
      { name: 'Ausentes', value: ausentes },
    ])
    setAlertas(alertasRes.data || [])
    setCargando(false)
  }

  const severidadBadge = (nivel) => {
    const n = (nivel || '').toLowerCase()
    if (n === 'alto' || n === 'alta') return 'bg-red-100 text-red-700'
    if (n === 'medio' || n === 'media') return 'bg-yellow-100 text-yellow-700'
    return 'bg-green-100 text-green-700'
  }

  return (
    <div className="flex min-h-screen" style={{ background: '#faf7f6' }}>
      <Sidebar />
      <main className="flex-1 p-6 overflow-auto">
        {/* Header */}
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-gray-800">Panel Principal</h2>
          <p className="text-gray-500 text-sm mt-0.5">
            Bienvenido, <span className="font-semibold" style={{ color: '#8B3A2A' }}>{usuario?.nombre} {usuario?.apellido}</span> — {usuario?.rol?.nombre_rol}
          </p>
        </div>

        {cargando ? (
          <div className="flex items-center justify-center h-64">
            <div className="flex flex-col items-center gap-3">
              <svg className="animate-spin w-8 h-8 text-red-800" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              <p className="text-gray-400 text-sm">Cargando datos...</p>
            </div>
          </div>
        ) : (
          <>
            {/* Stats */}
            <div className="grid grid-cols-4 gap-4 mb-6">
              <StatCard titulo="Total Alumnos" valor={stats.totalAlumnos.toLocaleString()}
                subtitulo="inscritos" borderColor="#8B3A2A" />
              <StatCard titulo="Docentes" valor={stats.totalDocentes}
                subtitulo="activos" borderColor="#C45B48" />
              <StatCard titulo="En Riesgo" valor={stats.enRiesgo}
                subtitulo="requieren atención" borderColor="#e8c5be" />
              <StatCard titulo="Tasa Reprobación" valor={`${stats.tasaReprobacion}%`}
                subtitulo="del total" borderColor="#f59e0b" />
            </div>

            {/* Gráficas */}
            <div className="grid grid-cols-5 gap-4 mb-6">
              <div className="col-span-3 bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
                <h3 className="font-semibold text-gray-700 mb-4">Promedio por Materia</h3>
                {calificacionesPorMateria.length > 0 ? (
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={calificacionesPorMateria} barSize={36}>
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                      <YAxis domain={[0, 10]} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                      <Tooltip cursor={{ fill: '#f1f5f9' }} />
                      <Bar dataKey="promedio" fill="#8B3A2A" radius={[6, 6, 0, 0]} name="Promedio" />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-48 text-gray-300 text-sm">Sin datos de calificaciones</div>
                )}
              </div>

              <div className="col-span-2 bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
                <h3 className="font-semibold text-gray-700 mb-4">Asistencia General</h3>
                {asistenciaData.some(d => d.value > 0) ? (
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie data={asistenciaData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={75} innerRadius={40}>
                        {asistenciaData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Pie>
                      <Legend iconType="circle" iconSize={8} />
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-48 text-gray-300 text-sm">Sin datos de asistencia</div>
                )}
              </div>
            </div>

            {/* Alertas */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
                <h3 className="font-semibold text-gray-700">Últimas Alertas Detectadas</h3>
                <span className="text-xs text-gray-400">{alertas.length} alertas recientes</span>
              </div>
              {alertas.length > 0 ? (
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      <th className="px-5 py-3">Alumno</th>
                      <th className="px-5 py-3">Tipo de Alerta</th>
                      <th className="px-5 py-3">Severidad</th>
                      <th className="px-5 py-3">Fecha</th>
                      <th className="px-5 py-3">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {alertas.map(a => (
                      <tr key={a.id_riesgo} className="hover:bg-gray-50 transition">
                        <td className="px-5 py-3 font-medium text-gray-800">{a.alumno?.nombre} {a.alumno?.apellido}</td>
                        <td className="px-5 py-3 text-gray-600">{a.tipo_riesgo?.nombre || '—'}</td>
                        <td className="px-5 py-3">
                          <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${severidadBadge(a.nivel_severidad?.nivel)}`}>
                            {a.nivel_severidad?.nivel || '—'}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-gray-500">{a.fecha_detectado}</td>
                        <td className="px-5 py-3">
                          <button className="font-medium text-xs transition hover:underline" style={{ color: '#8B3A2A' }}>Ver detalle</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="py-12 text-center text-gray-300 text-sm">No hay alertas registradas</div>
              )}
            </div>
          </>
        )}
      </main>
    </div>
  )
}
