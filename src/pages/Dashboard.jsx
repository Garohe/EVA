import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, AreaChart, Area
} from 'recharts'
import Layout from '../components/Layout'

export default function Dashboard() {
  const { usuario } = useAuth()
  const [stats, setStats] = useState({ totalAlumnos: 0, enRiesgo: 0, aprobados: 0, totalCals: 0 })
  const [calificacionesPorMateria, setCalificacionesPorMateria] = useState([])
  const [asistenciaData, setAsistenciaData] = useState([])
  const [alertas, setAlertas] = useState([])
  const [alumnosBajaAsistencia, setAlumnosBajaAsistencia] = useState([])
  const [alumnosRecientes, setAlumnosRecientes] = useState([])
  const [asistenciaPct, setAsistenciaPct] = useState(0)
  const [cargando, setCargando] = useState(true)
  const [filtroAsistencia, setFiltroAsistencia] = useState(80)

  const hoy = new Date().toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' })

  useEffect(() => { cargarDatos() }, [])

  const cargarDatos = async () => {
    setCargando(true)
    const [alumnosRes, riesgoRes, calRes, asistenciaRes, alertasRes, recientesRes] = await Promise.all([
      supabase.from('alumno').select('id_alumno', { count: 'exact' }),
      supabase.from('riesgo_academico').select('id_riesgo', { count: 'exact' }),
      supabase.from('calificacion').select('calificacion, materia(nombre_materia)'),
      supabase.from('asistencia').select('id_alumno, presente, alumno(nombre, apellido)'),
      supabase.from('riesgo_academico')
        .select('id_riesgo, descripcion, fecha_detectado, alumno(nombre,apellido), tipo_riesgo(nombre), nivel_severidad(nivel)')
        .limit(6).order('fecha_detectado', { ascending: false }),
      supabase.from('alumno')
        .select('id_alumno, nombre, apellido, grupo(nombre_grupo), fecha_nacimiento')
        .order('id_alumno', { ascending: false })
        .limit(5),
    ])

    const cals = calRes.data || []
    const aprobados = cals.filter(c => c.calificacion >= 6).length
    const porcentajeAprobacion = cals.length > 0 ? ((aprobados / cals.length) * 100).toFixed(1) : 0

    const porMateria = {}
    cals.forEach(c => {
      const nombre = c.materia?.nombre_materia || 'Sin materia'
      if (!porMateria[nombre]) porMateria[nombre] = { suma: 0, count: 0 }
      porMateria[nombre].suma += Number(c.calificacion)
      porMateria[nombre].count += 1
    })

    const calData = Object.entries(porMateria).map(([name, v]) => ({
      name: name.length > 12 ? name.substring(0, 12) + '…' : name,
      promedio: Number((v.suma / v.count).toFixed(1)),
      alerta: (v.suma / v.count) < 7
    }))

    const asistencias = asistenciaRes.data || []
    const presentes = asistencias.filter(a => a.presente).length
    const pctGeneral = asistencias.length > 0 ? ((presentes / asistencias.length) * 100).toFixed(1) : 0

    const porAlumno = {}
    asistencias.forEach(a => {
      if (!porAlumno[a.id_alumno]) porAlumno[a.id_alumno] = {
        nombre: `${a.alumno?.nombre} ${a.alumno?.apellido}`, total: 0, presentes: 0
      }
      porAlumno[a.id_alumno].total++
      if (a.presente) porAlumno[a.id_alumno].presentes++
    })

    setStats({ totalAlumnos: alumnosRes.count || 0, enRiesgo: riesgoRes.count || 0, aprobados: porcentajeAprobacion, totalCals: cals.length })
    setCalificacionesPorMateria(calData)
    setAsistenciaData([
      { name: 'Presentes', value: presentes },
      { name: 'Ausentes', value: asistencias.length - presentes }
    ])
    setAsistenciaPct(Number(pctGeneral))
    setAlumnosBajaAsistencia(
      Object.values(porAlumno)
        .map(a => ({ ...a, pct: Math.round((a.presentes / a.total) * 100) }))
        .sort((a, b) => a.pct - b.pct)
    )
    setAlertas(alertasRes.data || [])
    setAlumnosRecientes(recientesRes.data || [])
    setCargando(false)
  }

  const calcularEdad = (fecha) => {
    if (!fecha) return null
    const hoy = new Date(), nac = new Date(fecha)
    let edad = hoy.getFullYear() - nac.getFullYear()
    if (hoy.getMonth() - nac.getMonth() < 0 || (hoy.getMonth() === nac.getMonth() && hoy.getDate() < nac.getDate())) edad--
    return edad
  }

  const nivelColor = (nivel) => {
    if (!nivel) return { bg: '#f1f5f9', text: '#64748b' }
    if (nivel === 'Alta') return { bg: '#fef2f2', text: '#dc2626' }
    if (nivel === 'Media') return { bg: '#fff7ed', text: '#ea580c' }
    return { bg: '#fefce8', text: '#ca8a04' }
  }

  const SEVERITY_ORDER = { Alta: 0, Media: 1, Baja: 2 }

  if (cargando) return (
    <Layout>
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-emerald-200 border-t-[#1B4332] rounded-full animate-spin" />
          <p className="text-slate-400 font-bold text-sm tracking-wider uppercase">Cargando panel...</p>
        </div>
      </div>
    </Layout>
  )

  return (
    <Layout>
      <style jsx>{`
        .dashboard-wrapper {
          padding: 2rem;
          max-width: 1400px;
          margin: 0 auto;
        }

        /* KPI Cards */
        .kpi-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
          gap: 1.25rem;
          margin-bottom: 2rem;
        }

        .kpi-card {
          background: white;
          border-radius: 1.5rem;
          padding: 1.5rem;
          border: 1px solid #f1f5f9;
          box-shadow: 0 4px 6px -1px rgba(0,0,0,0.02);
          position: relative;
          overflow: hidden;
          transition: all 0.3s cubic-bezier(0.4,0,0.2,1);
        }

        .kpi-card:hover {
          transform: translateY(-3px);
          box-shadow: 0 12px 20px -5px rgba(0,0,0,0.06);
        }

        .kpi-card::after {
          content: '';
          position: absolute;
          top: 0; left: 0; right: 0;
          height: 3px;
          border-radius: 1.5rem 1.5rem 0 0;
        }

        .kpi-card.verde::after  { background: linear-gradient(90deg, #10b981, #064e3b); }
        .kpi-card.rojo::after   { background: linear-gradient(90deg, #f87171, #dc2626); }
        .kpi-card.ambar::after  { background: linear-gradient(90deg, #fbbf24, #d97706); }
        .kpi-card.azul::after   { background: linear-gradient(90deg, #60a5fa, #2563eb); }

        .kpi-icon {
          width: 2.75rem;
          height: 2.75rem;
          border-radius: 0.9rem;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 1rem;
        }

        /* Panel cards */
        .panel-card {
          background: white;
          border-radius: 2rem;
          padding: 1.75rem;
          border: 1px solid #f1f5f9;
          box-shadow: 0 4px 6px -1px rgba(0,0,0,0.02);
        }

        .panel-title {
          font-size: 1rem;
          font-weight: 900;
          color: #0f172a;
          margin-bottom: 1.5rem;
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        /* Alertas */
        .alerta-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0.75rem 1rem;
          border-radius: 0.875rem;
          background: #f8fafc;
          transition: all 0.2s;
          margin-bottom: 0.5rem;
        }

        .alerta-row:hover { background: #f1f5f9; }

        /* Tabla alumnos */
        .tabla-row {
          display: flex;
          align-items: center;
          gap: 1rem;
          padding: 0.6rem 0;
          border-bottom: 1px solid #f8fafc;
        }

        .tabla-row:last-child { border-bottom: none; }

        .avatar-sm {
          width: 2.25rem;
          height: 2.25rem;
          background: linear-gradient(135deg, #10b981 0%, #064e3b 100%);
          border-radius: 0.6rem;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-size: 0.7rem;
          font-weight: 900;
          flex-shrink: 0;
        }

        /* Barra asistencia */
        .asistencia-bar-bg {
          height: 6px;
          background: #f1f5f9;
          border-radius: 999px;
          overflow: hidden;
          flex: 1;
        }

        .asistencia-bar-fill {
          height: 100%;
          border-radius: 999px;
          transition: width 0.5s ease;
        }

        /* Dona central */
        .dona-wrapper {
          position: relative;
          width: 100%;
          height: 160px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .dona-center {
          position: absolute;
          display: flex;
          flex-direction: column;
          align-items: center;
          pointer-events: none;
        }

        .main-grid {
          display: grid;
          grid-template-columns: 1fr 1fr 1fr;
          gap: 1.5rem;
          margin-bottom: 1.5rem;
        }

        .bottom-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 1.5rem;
        }

        @media (max-width: 1100px) {
          .main-grid { grid-template-columns: 1fr 1fr; }
          .bottom-grid { grid-template-columns: 1fr; }
        }

        @media (max-width: 680px) {
          .main-grid { grid-template-columns: 1fr; }
          .kpi-grid { grid-template-columns: 1fr 1fr; }
        }
      `}</style>

      <div className="dashboard-wrapper">

        {/* ── HEADER ── */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 gap-2">
          <div>
            <h1 className="text-4xl font-black text-slate-900 tracking-tight">Panel de Control</h1>
            <p className="text-slate-500 font-bold text-base mt-1 capitalize">
              {hoy} <span className="text-emerald-600 mx-2">•</span> Ciclo 2025–2026
            </p>
          </div>
          <div className="flex items-center gap-2 bg-emerald-50 px-4 py-2 rounded-2xl border border-emerald-100">
            <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
            <span className="text-emerald-700 text-xs font-black uppercase tracking-widest">Sistema Activo</span>
          </div>
        </div>

        {/* ── KPI CARDS ── */}
        <div className="kpi-grid">

          <div className="kpi-card verde">
            <div className="kpi-icon" style={{ background: '#ecfdf5', color: '#059669' }}>
              <UsersIcon />
            </div>
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Estudiantes</p>
            <p className="text-3xl font-black text-slate-900 leading-none">{stats.totalAlumnos}</p>
            <p className="text-xs font-bold text-slate-400 mt-1">Inscritos activos</p>
          </div>

          <div className="kpi-card rojo">
            <div className="kpi-icon" style={{ background: '#fef2f2', color: '#dc2626' }}>
              <WarningIcon />
            </div>
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">En Riesgo</p>
            <p className="text-3xl font-black text-slate-900 leading-none">{stats.enRiesgo}</p>
            <p className="text-xs font-bold text-slate-400 mt-1">Requieren atención</p>
          </div>

          <div className="kpi-card ambar">
            <div className="kpi-icon" style={{ background: '#fffbeb', color: '#d97706' }}>
              <ChartIcon />
            </div>
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Aprobación</p>
            <p className="text-3xl font-black text-slate-900 leading-none">{stats.aprobados}%</p>
            <p className="text-xs font-bold text-slate-400 mt-1">Promedio general</p>
          </div>

          <div className="kpi-card azul">
            <div className="kpi-icon" style={{ background: '#eff6ff', color: '#2563eb' }}>
              <CheckIcon />
            </div>
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Asistencia</p>
            <p className="text-3xl font-black text-slate-900 leading-none">{asistenciaPct}%</p>
            <p className="text-xs font-bold text-slate-400 mt-1">Hoy en clases</p>
          </div>

        </div>

        {/* ── FILA PRINCIPAL ── */}
        <div className="main-grid">

          {/* Rendimiento por materia — ocupa 2 cols */}
          <div className="panel-card" style={{ gridColumn: 'span 2' }}>
            <div className="panel-title">
              <span>Rendimiento por Materia</span>
              <div className="flex gap-4">
                <span className="flex items-center gap-1.5 text-[10px] font-black text-slate-400 uppercase">
                  <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500" /> Aprobado
                </span>
                <span className="flex items-center gap-1.5 text-[10px] font-black text-slate-400 uppercase">
                  <span className="inline-block w-2.5 h-2.5 rounded-full bg-red-400" /> Alerta
                </span>
              </div>
            </div>

            {calificacionesPorMateria.length === 0 ? (
              <div className="flex items-center justify-center h-48 text-slate-300">
                <div className="text-center">
                  <p className="text-4xl mb-2">📊</p>
                  <p className="text-sm font-bold">Sin calificaciones registradas</p>
                </div>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={calificacionesPorMateria} barSize={32}>
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 700 }} dy={8} />
                  <YAxis hide domain={[0, 10]} />
                  <Tooltip
                    cursor={{ fill: '#f8fafc', radius: 8 }}
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 8px 24px rgba(0,0,0,0.08)', fontSize: '12px', fontWeight: 700 }}
                    formatter={(v) => [`${v} pts`, 'Promedio']}
                  />
                  <Bar dataKey="promedio" radius={[8, 8, 4, 4]}>
                    {calificacionesPorMateria.map((e, i) => (
                      <Cell key={i} fill={e.alerta ? '#f87171' : '#10b981'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Dona asistencia */}
          <div className="panel-card flex flex-col">
            <div className="panel-title">
              <span>Asistencia Hoy</span>
            </div>

            <div className="dona-wrapper">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={asistenciaData.every(d => d.value === 0) ? [{ name: 'Sin datos', value: 1 }] : asistenciaData}
                    innerRadius={52} outerRadius={68}
                    paddingAngle={asistenciaData.every(d => d.value === 0) ? 0 : 5}
                    dataKey="value" startAngle={90} endAngle={450}
                    strokeWidth={0}
                  >
                    {asistenciaData.every(d => d.value === 0)
                      ? <Cell fill="#f1f5f9" />
                      : <>
                          <Cell fill="#10b981" />
                          <Cell fill="#f1f5f9" />
                        </>
                    }
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="dona-center">
                <span className="text-3xl font-black text-slate-900 leading-none">{asistenciaPct}%</span>
                <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-1">Presentes</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-slate-50">
              <div className="text-center bg-emerald-50 rounded-xl py-3">
                <p className="text-xl font-black text-emerald-700">{asistenciaData[0]?.value || 0}</p>
                <p className="text-[9px] font-black text-emerald-500 uppercase tracking-widest mt-0.5">Asistieron</p>
              </div>
              <div className="text-center bg-slate-50 rounded-xl py-3">
                <p className="text-xl font-black text-slate-500">{asistenciaData[1]?.value || 0}</p>
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-0.5">Faltaron</p>
              </div>
            </div>
          </div>

        </div>

        {/* ── FILA INFERIOR ── */}
        <div className="bottom-grid">

          {/* Alertas */}
          <div className="panel-card">
            <div className="panel-title">
              <span>Alertas Recientes</span>
              <button className="text-[10px] font-black text-emerald-600 uppercase tracking-widest hover:text-emerald-800 transition-colors">
                Ver todas →
              </button>
            </div>

            {alertas.length === 0 ? (
              <div className="text-center py-8">
                <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center mx-auto mb-3">
                  <svg width="22" height="22" fill="none" stroke="#10b981" strokeWidth="2.5" viewBox="0 0 24 24">
                    <path d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <p className="text-sm font-black text-slate-400">Sin alertas registradas</p>
                <p className="text-xs text-slate-300 font-medium mt-1">Todo en orden</p>
              </div>
            ) : (
              [...alertas]
                .sort((a, b) => (SEVERITY_ORDER[a.nivel_severidad?.nivel] ?? 9) - (SEVERITY_ORDER[b.nivel_severidad?.nivel] ?? 9))
                .map((a) => {
                  const { bg, text } = nivelColor(a.nivel_severidad?.nivel)
                  return (
                    <div key={a.id_riesgo} className="alerta-row">
                      <div className="flex items-center gap-3">
                        <div className="avatar-sm">
                          {a.alumno?.nombre?.charAt(0)}{a.alumno?.apellido?.charAt(0)}
                        </div>
                        <div>
                          <p className="text-xs font-black text-slate-800">
                            {a.alumno?.nombre} {a.alumno?.apellido}
                          </p>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">
                            {a.tipo_riesgo?.nombre || 'Sin clasificar'}
                          </p>
                        </div>
                      </div>
                      <span className="text-[9px] font-black uppercase px-2.5 py-1 rounded-lg tracking-widest"
                        style={{ background: bg, color: text }}>
                        {a.nivel_severidad?.nivel || 'N/A'}
                      </span>
                    </div>
                  )
                })
            )}
          </div>

          {/* Panel derecho: baja asistencia + alumnos recientes */}
          <div className="flex flex-col gap-1.5">

            {/* Filtro baja asistencia */}
            <div className="panel-card" style={{ marginBottom: '1.5rem' }}>
              <div className="panel-title">
                <span>Baja Asistencia</span>
                <select
                  className="bg-slate-100 text-[10px] font-black px-3 py-1.5 rounded-xl outline-none text-slate-600"
                  value={filtroAsistencia}
                  onChange={(e) => setFiltroAsistencia(Number(e.target.value))}
                >
                  <option value={90}>Bajo 90%</option>
                  <option value={80}>Bajo 80%</option>
                  <option value={70}>Bajo 70%</option>
                  <option value={60}>Bajo 60%</option>
                </select>
              </div>

              {alumnosBajaAsistencia.filter(a => a.pct < filtroAsistencia).length === 0 ? (
                <div className="text-center py-5">
                  <p className="text-emerald-500 font-black text-sm">✓ Sin alumnos bajo el umbral</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {alumnosBajaAsistencia.filter(a => a.pct < filtroAsistencia).slice(0, 5).map((a, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <span className="text-xs font-bold text-slate-600 truncate w-32">{a.nombre}</span>
                      <div className="asistencia-bar-bg">
                        <div
                          className="asistencia-bar-fill"
                          style={{
                            width: `${a.pct}%`,
                            background: a.pct < 60 ? '#f87171' : a.pct < 75 ? '#fb923c' : '#fbbf24'
                          }}
                        />
                      </div>
                      <span className="text-[10px] font-black text-slate-500 w-8 text-right">{a.pct}%</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Alumnos recientes */}
            <div className="panel-card">
              <div className="panel-title">
                <span>Alumnos Recientes</span>
                <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Últimos registros</span>
              </div>

              {alumnosRecientes.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-4 font-bold">Sin registros</p>
              ) : (
                alumnosRecientes.map((a) => (
                  <div key={a.id_alumno} className="tabla-row">
                    <div className="avatar-sm">
                      {a.nombre?.charAt(0)}{a.apellido?.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-black text-slate-800 truncate">
                        {a.nombre} {a.apellido}
                      </p>
                      <p className="text-[10px] font-bold text-slate-400">
                        {a.grupo?.nombre_grupo || 'Sin grupo'}
                      </p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">
                        #{a.id_alumno}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>

          </div>
        </div>
      </div>
    </Layout>
  )
}

// ── Iconos ─────────────────────────────────────────────────────────
const UsersIcon = () => (
  <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
    <path d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
  </svg>
)
const WarningIcon = () => (
  <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
    <path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
  </svg>
)
const ChartIcon = () => (
  <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
    <path d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m0 0a2 2 0 002 2h2a2 2 0 002-2V5a2 2 0 00-2-2h-2a2 2 0 00-2 2v14" />
  </svg>
)
const CheckIcon = () => (
  <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
    <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
  </svg>
)