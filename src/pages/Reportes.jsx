import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import Sidebar from '../components/Sidebar'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'

export default function Reportes() {
  const [reporteCalificaciones, setReporteCalificaciones] = useState([])
  const [reporteAsistencia, setReporteAsistencia] = useState([])
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    cargarReportes()
  }, [])

  const cargarReportes = async () => {
    setCargando(true)

    const [calsRes, asistRes] = await Promise.all([
      supabase.from('calificacion').select('calificacion, periodo, materia(nombre_materia)'),
      supabase.from('asistencia').select('presente, alumno(nombre, apellido)'),
    ])

    // Reporte por periodo
    const porPeriodo = {}
    ;(calsRes.data || []).forEach(c => {
      if (!porPeriodo[c.periodo]) porPeriodo[c.periodo] = { suma: 0, count: 0, reprobados: 0 }
      porPeriodo[c.periodo].suma += Number(c.calificacion)
      porPeriodo[c.periodo].count += 1
      if (Number(c.calificacion) < 6) porPeriodo[c.periodo].reprobados += 1
    })
    setReporteCalificaciones(
      Object.entries(porPeriodo).map(([periodo, v]) => ({
        periodo,
        promedio: (v.suma / v.count).toFixed(1),
        reprobados: v.reprobados,
      }))
    )

    // Reporte asistencia por alumno
    const porAlumno = {}
    ;(asistRes.data || []).forEach(a => {
      const nombre = `${a.alumno?.nombre || ''} ${a.alumno?.apellido || ''}`.trim()
      if (!porAlumno[nombre]) porAlumno[nombre] = { total: 0, presentes: 0 }
      porAlumno[nombre].total += 1
      if (a.presente) porAlumno[nombre].presentes += 1
    })
    setReporteAsistencia(
      Object.entries(porAlumno).slice(0, 10).map(([nombre, v]) => ({
        nombre: nombre.length > 15 ? nombre.substring(0, 15) + '...' : nombre,
        porcentaje: ((v.presentes / v.total) * 100).toFixed(0),
      }))
    )

    setCargando(false)
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 p-6" style={{ background: '#faf7f6' }}>
        <h2 className="text-xl font-bold text-gray-800 mb-6">Reportes</h2>

        {cargando ? (
          <p className="text-gray-500">Cargando reportes...</p>
        ) : (
          <div className="flex flex-col gap-6">
            <div className="bg-white rounded-xl shadow-sm p-5">
              <h3 className="text-sm font-semibold text-gray-700 mb-4">Promedio de Calificaciones por Periodo</h3>
              {reporteCalificaciones.length > 0 ? (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={reporteCalificaciones}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="periodo" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 10]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="promedio" fill="#2563eb" radius={[4, 4, 0, 0]} name="Promedio" />
                    <Bar dataKey="reprobados" fill="#ef4444" radius={[4, 4, 0, 0]} name="Reprobados" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-sm text-gray-400 text-center py-10">Sin datos disponibles</p>
              )}
            </div>

            <div className="bg-white rounded-xl shadow-sm p-5">
              <h3 className="text-sm font-semibold text-gray-700 mb-4">Porcentaje de Asistencia por Alumno (Top 10)</h3>
              {reporteAsistencia.length > 0 ? (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={reporteAsistencia} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} unit="%" />
                    <YAxis dataKey="nombre" type="category" tick={{ fontSize: 10 }} width={100} />
                    <Tooltip formatter={(v) => `${v}%`} />
                    <Bar dataKey="porcentaje" fill="#16a34a" radius={[0, 4, 4, 0]} name="Asistencia %" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-sm text-gray-400 text-center py-10">Sin datos disponibles</p>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
