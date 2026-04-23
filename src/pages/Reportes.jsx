import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import Layout from '../components/Layout'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from 'recharts'

const TooltipPersonalizado = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="card px-3 py-2 text-xs">
        <p className="font-bold mb-1" style={{ color: 'var(--texto-2)' }}>{label}</p>
        {payload.map((p, i) => (
          <p key={i} style={{ color: p.fill }}>{p.name}: <span className="font-black">{p.value}</span></p>
        ))}
      </div>
    )
  }
  return null
}

export default function Reportes() {
  const [reporteCalificaciones, setReporteCalificaciones] = useState([])
  const [reporteAsistencia, setReporteAsistencia] = useState([])
  const [cargando, setCargando] = useState(true)

  useEffect(() => { cargarReportes() }, [])

  const cargarReportes = async () => {
    setCargando(true)
    const [calsRes, asistRes] = await Promise.all([
      supabase.from('calificacion').select('calificacion, periodo, materia(nombre_materia)'),
      supabase.from('asistencia').select('presente, alumno(nombre, apellido)'),
    ])

    const porPeriodo = {}
    ;(calsRes.data || []).forEach(c => {
      if (!porPeriodo[c.periodo]) porPeriodo[c.periodo] = { suma: 0, count: 0, reprobados: 0 }
      porPeriodo[c.periodo].suma += Number(c.calificacion)
      porPeriodo[c.periodo].count += 1
      if (Number(c.calificacion) < 6) porPeriodo[c.periodo].reprobados += 1
    })
    setReporteCalificaciones(
      Object.entries(porPeriodo).map(([periodo, v]) => ({
        periodo, promedio: Number((v.suma / v.count).toFixed(1)), reprobados: v.reprobados,
      }))
    )

    const porAlumno = {}
    ;(asistRes.data || []).forEach(a => {
      const nombre = `${a.alumno?.nombre || ''} ${a.alumno?.apellido || ''}`.trim()
      if (!porAlumno[nombre]) porAlumno[nombre] = { total: 0, presentes: 0 }
      porAlumno[nombre].total += 1
      if (a.presente) porAlumno[nombre].presentes += 1
    })
    setReporteAsistencia(
      Object.entries(porAlumno).slice(0, 10)
        .map(([nombre, v]) => ({ nombre: nombre.length > 18 ? nombre.substring(0, 18) + '…' : nombre, porcentaje: Number(((v.presentes / v.total) * 100).toFixed(0)) }))
        .sort((a, b) => a.porcentaje - b.porcentaje)
    )
    setCargando(false)
  }

  return (
    <Layout>
      <div className="p-6">
        <div className="mb-6 anim-fade-in">
          <h2 style={{ color: 'var(--verde-oscuro)', fontFamily: 'Playfair Display, Georgia, serif', fontSize: '1.5rem', fontWeight: 700 }}>Reportes</h2>
          <p className="text-sm mt-0.5" style={{ color: 'var(--texto-2)', fontFamily: 'Lato, sans-serif' }}>Análisis de calificaciones y asistencia</p>
        </div>

        {cargando ? (
          <div className="flex items-center justify-center h-64">
            <div className="flex flex-col items-center gap-3">
              <div className="spinner" />
              <p className="text-sm" style={{ color: 'var(--texto-3)' }}>Cargando reportes...</p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            {/* Calificaciones por bimestre */}
            <div className="card p-5 anim-fade-in-up">
              <div className="flex items-center gap-3 mb-5">
                <span className="linea-dorada" />
                <h3 className="font-bold" style={{ color: 'var(--verde-oscuro)', fontFamily: 'Playfair Display, Georgia, serif' }}>Promedio de Calificaciones por Bimestre</h3>
              </div>
              {reporteCalificaciones.length > 0 ? (
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={reporteCalificaciones} barSize={32} barGap={6}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--crema-borde)" vertical={false} />
                    <XAxis dataKey="periodo" tick={{ fontSize: 11, fontFamily: 'Lato, sans-serif', fill: 'var(--texto-2)' }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 10]} tick={{ fontSize: 11, fontFamily: 'Lato, sans-serif', fill: 'var(--texto-2)' }} axisLine={false} tickLine={false} />
                    <Tooltip content={<TooltipPersonalizado />} cursor={{ fill: 'rgba(27,67,50,0.04)' }} />
                    <Bar dataKey="promedio" radius={[6, 6, 0, 0]} name="Promedio">
                      {reporteCalificaciones.map((e, i) => <Cell key={i} fill={e.promedio < 7 ? '#f87171' : 'var(--verde-medio)'} />)}
                    </Bar>
                    <Bar dataKey="reprobados" fill="rgba(248,113,113,0.35)" radius={[6, 6, 0, 0]} name="Reprobados" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-sm text-center py-10" style={{ color: 'var(--texto-3)' }}>Sin datos disponibles</p>
              )}
              <div className="flex gap-5 mt-3 justify-end">
                {[
                  { color: 'var(--verde-medio)', label: 'Promedio ≥ 7' },
                  { color: '#f87171', label: 'Promedio < 7' },
                  { color: 'rgba(248,113,113,0.5)', label: 'Reprobados' },
                ].map((l, i) => (
                  <div key={i} className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--texto-3)', fontFamily: 'Lato, sans-serif' }}>
                    <div className="w-3 h-3 rounded-sm" style={{ background: l.color }} />{l.label}
                  </div>
                ))}
              </div>
            </div>

            {/* Asistencia por alumno */}
            <div className="card p-5 anim-fade-in-up anim-delay-1">
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-3">
                  <span className="linea-dorada" />
                  <h3 className="font-bold" style={{ color: 'var(--verde-oscuro)', fontFamily: 'Playfair Display, Georgia, serif' }}>Porcentaje de Asistencia por Alumno</h3>
                </div>
                <span className="text-xs" style={{ color: 'var(--texto-3)', fontFamily: 'Lato, sans-serif' }}>Top 10 con menor asistencia</span>
              </div>
              {reporteAsistencia.length > 0 ? (
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={reporteAsistencia} layout="vertical" barSize={16}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--crema-borde)" horizontal={false} />
                    <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fontFamily: 'Lato, sans-serif', fill: 'var(--texto-2)' }} axisLine={false} tickLine={false} unit="%" />
                    <YAxis dataKey="nombre" type="category" tick={{ fontSize: 10, fontFamily: 'Lato, sans-serif', fill: 'var(--texto-2)' }} width={120} axisLine={false} tickLine={false} />
                    <Tooltip content={<TooltipPersonalizado />} cursor={{ fill: 'rgba(27,67,50,0.04)' }} />
                    <Bar dataKey="porcentaje" radius={[0, 6, 6, 0]} name="Asistencia %">
                      {reporteAsistencia.map((e, i) => (
                        <Cell key={i} fill={e.porcentaje < 70 ? '#f87171' : e.porcentaje < 80 ? 'var(--dorado)' : 'var(--verde-medio)'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-sm text-center py-10" style={{ color: 'var(--texto-3)' }}>Sin datos disponibles</p>
              )}
              <div className="flex gap-5 mt-3 justify-end">
                {[
                  { color: 'var(--verde-medio)', label: '≥ 80%' },
                  { color: 'var(--dorado)', label: '70–79%' },
                  { color: '#f87171', label: '< 70%' },
                ].map((l, i) => (
                  <div key={i} className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--texto-3)', fontFamily: 'Lato, sans-serif' }}>
                    <div className="w-3 h-3 rounded-sm" style={{ background: l.color }} />{l.label}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  )
}
