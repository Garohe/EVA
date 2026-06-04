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
  const [alumnosDetalle, setAlumnosDetalle] = useState([])
  const [modalCorreo, setModalCorreo] = useState({ abierto: false, alumno: null })
  const [enviando, setEnviando] = useState(false)
  const [mensajeEnvio, setMensajeEnvio] = useState('')
  const [busquedaReporte, setBusquedaReporte] = useState('')

  useEffect(() => { cargarReportes() }, [])

  const cargarReportes = async () => {
    setCargando(true)
    const [calsRes, asistRes, alumnosRes] = await Promise.all([
      supabase.from('calificacion').select('calificacion, periodo, materia(nombre_materia), id_alumno'),
      supabase.from('asistencia').select('presente, alumno(id_alumno, nombre, apellido, email_tutor, nombre_tutor, telefono_tutor)'),
      supabase.from('alumno').select('id_alumno, nombre, apellido, email_tutor, nombre_tutor, telefono_tutor, grupo(nombre_grupo)'),
    ])

    const porPeriodo = {}
    ;(calsRes.data || []).forEach(c => {
      if (!porPeriodo[c.periodo]) porPeriodo[c.periodo] = { suma: 0, count: 0, enRiesgo: 0 }
      porPeriodo[c.periodo].suma += Number(c.calificacion)
      porPeriodo[c.periodo].count += 1
      if (Number(c.calificacion) < 7) porPeriodo[c.periodo].enRiesgo += 1
    })
    setReporteCalificaciones(
      Object.entries(porPeriodo).map(([periodo, v]) => ({
        periodo, promedio: Number((v.suma / v.count).toFixed(1)), enRiesgo: v.enRiesgo,
      }))
    )

    // Asistencia por alumno con detalle
    const porAlumno = {}
    ;(asistRes.data || []).forEach(a => {
      const id = a.alumno?.id_alumno
      if (!id) return
      const nombre = `${a.alumno?.nombre || ''} ${a.alumno?.apellido || ''}`.trim()
      if (!porAlumno[id]) porAlumno[id] = {
        nombre, total: 0, presentes: 0,
        email_tutor: a.alumno?.email_tutor,
        nombre_tutor: a.alumno?.nombre_tutor,
      }
      porAlumno[id].total += 1
      if (a.presente) porAlumno[id].presentes += 1
    })

    const asistenciaArr = Object.entries(porAlumno)
      .map(([id, v]) => ({
        id,
        nombre: v.nombre.length > 18 ? v.nombre.substring(0, 18) + '…' : v.nombre,
        nombreCompleto: v.nombre,
        porcentaje: Number(((v.presentes / v.total) * 100).toFixed(0)),
        total: v.total,
        presentes: v.presentes,
        faltas: v.total - v.presentes,
        email_tutor: v.email_tutor,
        nombre_tutor: v.nombre_tutor,
      }))
      .sort((a, b) => a.porcentaje - b.porcentaje)

    setReporteAsistencia(asistenciaArr.slice(0, 10))
    setAlumnosDetalle(alumnosRes.data || [])
    setCargando(false)
  }

  const enviarCorreoTutor = (alumnoReporte) => {
    // Buscar datos completos del alumno
    const alumnoCompleto = alumnosDetalle.find(a => String(a.id_alumno) === String(alumnoReporte.id)) || {}
    const email = alumnoCompleto.email_tutor || alumnoReporte.email_tutor
    const nombreTutor = alumnoCompleto.nombre_tutor || alumnoReporte.nombre_tutor || 'Padre/Tutor'
    const nombreAlumno = alumnoReporte.nombreCompleto || alumnoReporte.nombre
    const grupo = alumnoCompleto.grupo?.nombre_grupo || ''

    if (!email) {
      setModalCorreo({ abierto: true, alumno: { ...alumnoReporte, sinCorreo: true } })
      return
    }

    const asunto = `Reporte de Asistencia - ${nombreAlumno} - Escuela Secundaria Técnica No. 34`
    const cuerpo = [
      `Estimado/a ${nombreTutor},`,
      '',
      `Le informamos sobre la situación de asistencia de su hijo/a ${nombreAlumno}${grupo ? ` del grupo ${grupo}` : ''}:`,
      '',
      `- Días registrados: ${alumnoReporte.total}`,
      `- Días presente: ${alumnoReporte.presentes}`,
      `- Faltas: ${alumnoReporte.faltas}`,
      `- Porcentaje de asistencia: ${alumnoReporte.porcentaje}%`,
      '',
      alumnoReporte.porcentaje < 80
        ? 'El porcentaje de asistencia se encuentra por debajo del mínimo recomendado (80%). Le solicitamos su apoyo para mejorar la asistencia del alumno.'
        : 'El alumno mantiene un buen porcentaje de asistencia. Le agradecemos su apoyo.',
      '',
      'Atentamente,',
      'Escuela Secundaria Técnica No. 34',
      'Villa de Zaachila, Oaxaca',
    ].join('\n')

    window.open(`mailto:${email}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpo)}`, '_self')
    setMensajeEnvio(`Se abrió el cliente de correo para enviar reporte de ${nombreAlumno}`)
    setTimeout(() => setMensajeEnvio(''), 4000)
  }

  const enviarCorreosTodos = () => {
    const alumnosConCorreo = reporteAsistencia.filter(a => {
      const completo = alumnosDetalle.find(al => String(al.id_alumno) === String(a.id))
      return completo?.email_tutor || a.email_tutor
    })

    if (alumnosConCorreo.length === 0) {
      setMensajeEnvio('Ningún alumno del reporte tiene correo de tutor registrado')
      setTimeout(() => setMensajeEnvio(''), 4000)
      return
    }

    alumnosConCorreo.forEach((a, i) => {
      setTimeout(() => enviarCorreoTutor(a), i * 500)
    })
  }

  return (
    <Layout>
      <div className="p-6">
        <div className="mb-6 anim-fade-in flex items-center justify-between">
          <div>
            <h2 style={{ color: 'var(--verde-oscuro)', fontFamily: 'Playfair Display, Georgia, serif', fontSize: '1.5rem', fontWeight: 700 }}>Reportes</h2>
            <p className="text-sm mt-0.5" style={{ color: 'var(--texto-2)', fontFamily: 'Lato, sans-serif' }}>Análisis de calificaciones y asistencia</p>
          </div>
        </div>

        {mensajeEnvio && (
          <div style={{
            background: '#ecfdf5', border: '1px solid #a7f3d0', color: '#059669',
            padding: '0.75rem 1.25rem', borderRadius: '1rem', marginBottom: '1rem',
            fontSize: '0.875rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem',
          }}>
            <span style={{ fontSize: '1.1rem' }}>✓</span> {mensajeEnvio}
          </div>
        )}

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
                    <Bar dataKey="enRiesgo" fill="rgba(234,88,12,0.35)" radius={[6, 6, 0, 0]} name="En Riesgo" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-sm text-center py-10" style={{ color: 'var(--texto-3)' }}>Sin datos disponibles</p>
              )}
              <div className="flex gap-5 mt-3 justify-end">
                {[
                  { color: 'var(--verde-medio)', label: 'Promedio ≥ 7' },
                  { color: '#f87171', label: 'Promedio < 7' },
                  { color: 'rgba(234,88,12,0.5)', label: 'En Riesgo (<7)' },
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
                <div className="flex items-center gap-3">
                  <span className="text-xs" style={{ color: 'var(--texto-3)', fontFamily: 'Lato, sans-serif' }}>Top 10 con menor asistencia</span>
                  <button
                    onClick={enviarCorreosTodos}
                    style={{
                      background: '#1B4332', color: 'white', border: 'none', cursor: 'pointer',
                      padding: '0.5rem 1rem', borderRadius: '0.75rem', fontSize: '0.75rem', fontWeight: 700,
                      display: 'flex', alignItems: 'center', gap: '0.4rem',
                    }}
                  >
                    <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                      <path d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                    Enviar a Tutores
                  </button>
                </div>
              </div>
              {reporteAsistencia.length > 0 ? (
                <>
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

                  {/* Tabla con botones de envío individual */}
                  <div style={{ marginTop: '1.5rem', borderTop: '1px solid #f1f5f9', paddingTop: '1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                      <p style={{ fontSize: '0.7rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em', color: '#94a3b8' }}>
                        Enviar reporte individual al tutor
                      </p>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '0.75rem', padding: '0.4rem 0.75rem' }}>
                        <svg width="14" height="14" fill="none" stroke="#94a3b8" strokeWidth="2.5" viewBox="0 0 24 24">
                          <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                        <input
                          type="text"
                          placeholder="Filtrar alumno..."
                          value={busquedaReporte}
                          onChange={e => setBusquedaReporte(e.target.value)}
                          style={{ background: 'transparent', border: 'none', outline: 'none', fontSize: '0.8rem', color: '#1e293b', width: 140 }}
                        />
                      </div>
                    </div>
                    <div style={{ display: 'grid', gap: '0.5rem' }}>
                      {reporteAsistencia
                        .filter(a => !busquedaReporte || (a.nombreCompleto || a.nombre).toLowerCase().includes(busquedaReporte.toLowerCase()))
                        .map((a, i) => {
                        const alumnoCompleto = alumnosDetalle.find(al => String(al.id_alumno) === String(a.id))
                        const correoTutor = alumnoCompleto?.email_tutor || a.email_tutor
                        return (
                        <div key={i} style={{
                          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                          padding: '0.6rem 1rem', borderRadius: '0.75rem',
                          background: a.porcentaje < 70 ? '#fef2f2' : a.porcentaje < 80 ? '#fffbeb' : '#f8fafc',
                          border: `1px solid ${a.porcentaje < 70 ? '#fecaca' : a.porcentaje < 80 ? '#fde68a' : '#e2e8f0'}`,
                        }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: 1, minWidth: 0 }}>
                            <span style={{
                              fontSize: '0.8rem', fontWeight: 900, flexShrink: 0,
                              color: a.porcentaje < 70 ? '#dc2626' : a.porcentaje < 80 ? '#d97706' : '#059669',
                            }}>{a.porcentaje}%</span>
                            <div style={{ minWidth: 0 }}>
                              <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#1e293b', display: 'block' }}>{a.nombreCompleto || a.nombre}</span>
                              <span style={{ fontSize: '0.65rem', color: correoTutor ? '#64748b' : '#dc2626' }}>
                                {correoTutor || 'Sin correo de tutor'}
                              </span>
                            </div>
                            <span style={{ fontSize: '0.7rem', color: '#94a3b8', flexShrink: 0 }}>({a.faltas} faltas)</span>
                          </div>
                          <button
                            onClick={() => enviarCorreoTutor(a)}
                            style={{
                              background: correoTutor ? 'white' : '#f1f5f9', border: '1px solid #e2e8f0', cursor: correoTutor ? 'pointer' : 'not-allowed',
                              padding: '0.35rem 0.75rem', borderRadius: '0.5rem', fontSize: '0.7rem',
                              fontWeight: 700, color: correoTutor ? '#1B4332' : '#94a3b8', display: 'flex', alignItems: 'center', gap: '0.3rem',
                              transition: 'all 0.2s', flexShrink: 0,
                            }}
                          >
                            <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                              <path d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                            </svg>
                            Enviar
                          </button>
                        </div>
                        )
                      })}
                    </div>
                  </div>
                </>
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

        {/* Modal sin correo */}
        {modalCorreo.abierto && (
          <div
            style={{
              position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.5)',
              backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center',
              justifyContent: 'center', zIndex: 9999, padding: '1rem',
            }}
            onClick={(e) => { if (e.target === e.currentTarget) setModalCorreo({ abierto: false, alumno: null }) }}
          >
            <div style={{
              background: 'white', width: '100%', maxWidth: '400px', borderRadius: '1.5rem',
              padding: '2rem', textAlign: 'center',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)',
            }}>
              <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>✉️</div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#1e293b', marginBottom: '0.5rem' }}>
                Sin correo registrado
              </h3>
              <p style={{ fontSize: '0.85rem', color: '#64748b', marginBottom: '1.5rem' }}>
                El tutor de <strong>{modalCorreo.alumno?.nombreCompleto || modalCorreo.alumno?.nombre}</strong> no tiene correo electrónico registrado.
                Agrégalo en el módulo de Alumnos.
              </p>
              <button
                onClick={() => setModalCorreo({ abierto: false, alumno: null })}
                style={{
                  background: '#1B4332', color: 'white', border: 'none', cursor: 'pointer',
                  padding: '0.75rem 2rem', borderRadius: '1rem', fontWeight: 700, fontSize: '0.875rem',
                }}
              >
                Entendido
              </button>
            </div>
          </div>
        )}
      </div>
    </Layout>
  )
}
