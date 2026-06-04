import { useEffect, useState, useMemo } from 'react'
import { supabase } from '../lib/supabase'
import Layout from '../components/Layout'
import { useAuth } from '../context/AuthContext'
import { tieneAcceso } from '../lib/permisos'

const ITEMS_POR_PAGINA = 8

export default function Asistencia() {
  const { rol, esPadre, esDocente, idsAlumnosVinculados, gruposDocente } = useAuth()
  const [alumnos, setAlumnos] = useState([])
  const [grupos, setGrupos] = useState([])
  const [materias, setMaterias] = useState([])
  const [grupSel, setGrupSel] = useState('')
  const [materiaSel, setMateriaSel] = useState('')
  const hoyISO = new Date().toISOString().split('T')[0]
  const [fecha, setFecha] = useState(hoyISO)

  // Validar que la fecha no sea fin de semana ni futura
  const validarFecha = (fechaStr) => {
    const d = new Date(fechaStr + 'T12:00:00')
    const dia = d.getDay()
    if (dia === 0 || dia === 6) {
      setMensaje({ texto: 'No se puede registrar asistencia en fin de semana (sábado/domingo)', tipo: 'error' })
      setTimeout(() => setMensaje({ texto: '', tipo: '' }), 4000)
      return false
    }
    if (fechaStr > hoyISO) {
      setMensaje({ texto: 'No se puede registrar asistencia en una fecha futura', tipo: 'error' })
      setTimeout(() => setMensaje({ texto: '', tipo: '' }), 4000)
      return false
    }
    return true
  }

  const cambiarFecha = (nuevaFecha) => {
    if (validarFecha(nuevaFecha)) {
      setFecha(nuevaFecha)
    }
  }
  const [estados, setEstados] = useState({})
  const [guardando, setGuardando] = useState(false)
  const [mensaje, setMensaje] = useState({ texto: '', tipo: '' })
  const [pagina, setPagina] = useState(1)
  const [busqueda, setBusqueda] = useState('')
  const [justificaciones, setJustificaciones] = useState({})
  const [modalJustificacion, setModalJustificacion] = useState({ abierto: false, idAlumno: null, nombre: '' })
  const [textoJustificacion, setTextoJustificacion] = useState('')

  // Estado para vista de padre
  const [hijosData, setHijosData] = useState([])
  const [asistenciasHijos, setAsistenciasHijos] = useState([])
  const [cargandoHijos, setCargandoHijos] = useState(false)

  // Cargar datos de hijos para el padre
  useEffect(() => {
    if (esPadre && idsAlumnosVinculados.length > 0) {
      cargarDatosHijos()
    }
  }, [esPadre, idsAlumnosVinculados])

  const cargarDatosHijos = async () => {
    setCargandoHijos(true)
    const { data: alumnosData } = await supabase
      .from('alumno')
      .select('id_alumno, nombre, apellido, grupo(nombre_grupo)')
      .in('id_alumno', idsAlumnosVinculados)

    const { data: asistData } = await supabase
      .from('asistencia')
      .select('id_alumno, fecha, presente')
      .in('id_alumno', idsAlumnosVinculados)
      .order('fecha', { ascending: false })
      .limit(500)

    setHijosData(alumnosData || [])
    setAsistenciasHijos(asistData || [])
    setCargandoHijos(false)
  }

  useEffect(() => { if (!esPadre) cargarCatalogos() }, [esPadre])
  useEffect(() => { if (!esPadre && alumnos.length > 0) cargarAsistenciasDia() }, [esPadre, fecha, alumnos])

  const cargarCatalogos = async () => {
    const [gruposRes, materiasRes] = await Promise.all([
      esDocente && gruposDocente.length > 0
        ? supabase.from('grupo').select('*').in('id_grupo', gruposDocente.map(g => g.id_grupo)).order('nombre_grupo')
        : supabase.from('grupo').select('*').order('nombre_grupo'),
      supabase.from('materia').select('*').order('nombre_materia'),
    ])
    setGrupos(gruposRes.data || [])
    setMaterias(materiasRes.data || [])
  }

  const cargarAlumnos = async (idGrupo) => {
    const query = supabase.from('alumno').select('*').order('apellido')
    if (idGrupo) query.eq('id_grupo', idGrupo)
    const { data } = await query
    setAlumnos(data || [])
    const mapa = {}
    ;(data || []).forEach(a => { mapa[a.id_alumno] = 'presente' })
    setEstados(mapa)
    setPagina(1)
  }

  const cargarAsistenciasDia = async () => {
    const ids = alumnos.map(a => a.id_alumno)
    if (ids.length === 0) return
    const { data } = await supabase.from('asistencia').select('*').eq('fecha', fecha).in('id_alumno', ids)
    if (data && data.length > 0) {
      const mapa = { ...estados }
      data.forEach(a => { mapa[a.id_alumno] = a.presente ? 'presente' : 'falta' })
      setEstados(mapa)
    }
  }

  const guardar = async () => {
    if (alumnos.length === 0) return
    setGuardando(true)
    const registros = alumnos.map((a) => ({
      id_asistencia: Math.floor(Math.random() * 2000000000) + 100000,
      id_alumno: a.id_alumno,
      fecha,
      presente: estados[a.id_alumno] === 'presente',
    }))
    const { error } = await supabase.from('asistencia').upsert(registros)
    setGuardando(false)
    if (error) {
      setMensaje({ texto: 'Error al sincronizar', tipo: 'error' })
    } else {
      setMensaje({ texto: 'Asistencia guardada correctamente', tipo: 'ok' })
      setTimeout(() => setMensaje({ texto: '', tipo: '' }), 3000)
    }
  }

  const abrirJustificacion = (alumno) => {
    setModalJustificacion({ abierto: true, idAlumno: alumno.id_alumno, nombre: `${alumno.nombre} ${alumno.apellido}` })
    setTextoJustificacion(justificaciones[alumno.id_alumno] || '')
  }

  const guardarJustificacion = () => {
    if (textoJustificacion.trim()) {
      setJustificaciones(prev => ({ ...prev, [modalJustificacion.idAlumno]: textoJustificacion.trim() }))
      setMensaje({ texto: 'Justificación registrada', tipo: 'ok' })
      setTimeout(() => setMensaje({ texto: '', tipo: '' }), 3000)
    }
    setModalJustificacion({ abierto: false, idAlumno: null, nombre: '' })
    setTextoJustificacion('')
  }

  const marcarTodos = (tipo) => {
    const nuevo = {}
    alumnos.forEach(a => { nuevo[a.id_alumno] = tipo })
    setEstados(nuevo)
  }

  const toggleEstado = (id, tipo) => {
    setEstados(prev => ({ ...prev, [id]: tipo }))
  }

  const alumnosFiltrados = useMemo(() => {
    if (!busqueda.trim()) return alumnos
    return alumnos.filter(a =>
      `${a.nombre} ${a.apellido}`.toLowerCase().includes(busqueda.toLowerCase()) ||
      String(a.id_alumno).includes(busqueda)
    )
  }, [alumnos, busqueda])

  // Defensa en profundidad (después de todos los hooks)
  if (!tieneAcceso(rol, 'asistencia')) {
    return (
      <Layout>
        <div style={{ padding: '4rem', textAlign: 'center' }}>
          <p style={{ fontSize: '3rem', marginBottom: '1rem' }}>🔒</p>
          <h2 style={{ color: '#1e293b', fontWeight: 900, marginBottom: '0.5rem' }}>Sin acceso</h2>
          <p style={{ color: '#94a3b8' }}>No tienes permiso para acceder a este módulo.</p>
        </div>
      </Layout>
    )
  }

  // ── VISTA PADRE/TUTOR: solo lectura de asistencia de sus hijos ──
  if (esPadre) {
    const resumenPorHijo = hijosData.map(hijo => {
      const registros = asistenciasHijos.filter(a => a.id_alumno === hijo.id_alumno)
      const total = registros.length
      const presentes = registros.filter(r => r.presente).length
      const faltas = total - presentes
      const pct = total > 0 ? Math.round((presentes / total) * 100) : 0
      return { ...hijo, registros, total, presentes, faltas, pct }
    })

    return (
      <Layout>
        <div style={{ padding: '2rem', maxWidth: 1100, margin: '0 auto' }}>
          <h1 style={{ fontSize: '2rem', fontWeight: 900, color: '#1e293b', marginBottom: '0.25rem' }}>
            Asistencia de mi hijo/a
          </h1>
          <p style={{ color: '#94a3b8', fontWeight: 600, marginBottom: '2rem' }}>
            Consulta el historial de asistencia
          </p>

          {cargandoHijos ? (
            <div style={{ textAlign: 'center', padding: '3rem' }}>
              <div style={{ width: 40, height: 40, border: '3px solid #e2e8f0', borderTop: '3px solid #1B4332', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 1rem' }} />
              <p style={{ color: '#94a3b8', fontWeight: 600 }}>Cargando datos...</p>
            </div>
          ) : hijosData.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem', background: '#f8fafc', borderRadius: '1.5rem', border: '1px solid #e2e8f0' }}>
              <p style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>👨‍👧</p>
              <p style={{ color: '#64748b', fontWeight: 700 }}>No se encontraron alumnos vinculados a tu cuenta.</p>
              <p style={{ color: '#94a3b8', fontSize: '0.875rem' }}>Contacta a la administración para vincular a tu hijo/a.</p>
            </div>
          ) : (
            resumenPorHijo.map(hijo => (
              <div key={hijo.id_alumno} style={{ background: 'white', borderRadius: '1.5rem', border: '1px solid #e2e8f0', padding: '1.5rem', marginBottom: '1.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                  <div>
                    <h2 style={{ fontSize: '1.25rem', fontWeight: 900, color: '#1e293b', margin: 0 }}>
                      {hijo.nombre} {hijo.apellido}
                    </h2>
                    <p style={{ color: '#94a3b8', fontSize: '0.8rem', fontWeight: 600, margin: 0 }}>
                      {hijo.grupo?.nombre_grupo || 'Sin grupo'}
                    </p>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '1.75rem', fontWeight: 900, color: hijo.pct >= 80 ? '#059669' : hijo.pct >= 60 ? '#d97706' : '#dc2626' }}>
                      {hijo.pct}%
                    </div>
                    <p style={{ fontSize: '0.7rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', margin: 0 }}>Asistencia</p>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem', marginBottom: '1.25rem' }}>
                  <div style={{ background: '#ecfdf5', borderRadius: '1rem', padding: '0.75rem', textAlign: 'center' }}>
                    <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#059669' }}>{hijo.presentes}</div>
                    <div style={{ fontSize: '0.65rem', fontWeight: 700, color: '#059669', textTransform: 'uppercase' }}>Presentes</div>
                  </div>
                  <div style={{ background: '#fef2f2', borderRadius: '1rem', padding: '0.75rem', textAlign: 'center' }}>
                    <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#dc2626' }}>{hijo.faltas}</div>
                    <div style={{ fontSize: '0.65rem', fontWeight: 700, color: '#dc2626', textTransform: 'uppercase' }}>Faltas</div>
                  </div>
                  <div style={{ background: '#f8fafc', borderRadius: '1rem', padding: '0.75rem', textAlign: 'center' }}>
                    <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#64748b' }}>{hijo.total}</div>
                    <div style={{ fontSize: '0.65rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Total registros</div>
                  </div>
                </div>

                {/* Barra de progreso */}
                <div style={{ width: '100%', height: 6, background: '#f1f5f9', borderRadius: 999, overflow: 'hidden', marginBottom: '1rem' }}>
                  <div style={{ height: '100%', width: `${hijo.pct}%`, background: hijo.pct >= 80 ? '#10b981' : hijo.pct >= 60 ? '#f59e0b' : '#ef4444', borderRadius: 999, transition: 'width 0.5s' }} />
                </div>

                {/* Últimos registros */}
                {hijo.registros.length > 0 && (
                  <div>
                    <p style={{ fontSize: '0.7rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em', color: '#94a3b8', marginBottom: '0.5rem' }}>
                      Últimos registros
                    </p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', maxHeight: 200, overflowY: 'auto' }}>
                      {hijo.registros.slice(0, 20).map((r, i) => (
                        <div key={i} style={{
                          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                          padding: '0.5rem 0.75rem', borderRadius: '0.75rem', fontSize: '0.8rem',
                          background: r.presente ? '#f0fdf4' : '#fef2f2',
                        }}>
                          <span style={{ fontWeight: 600, color: '#475569' }}>
                            {new Date(r.fecha + 'T12:00:00').toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric', month: 'short' })}
                          </span>
                          <span style={{
                            fontWeight: 700, fontSize: '0.7rem', padding: '2px 8px', borderRadius: 8,
                            background: r.presente ? '#dcfce7' : '#fecaca',
                            color: r.presente ? '#16a34a' : '#dc2626',
                          }}>
                            {r.presente ? 'Presente' : 'Falta'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
        <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
      </Layout>
    )
  }

  const alumnosPagina = alumnosFiltrados.slice((pagina - 1) * ITEMS_POR_PAGINA, pagina * ITEMS_POR_PAGINA)
  const totalPaginas = Math.ceil(alumnosFiltrados.length / ITEMS_POR_PAGINA)

  // Contadores
  const presentes  = Object.values(estados).filter(e => e === 'presente').length
  const retardos   = Object.values(estados).filter(e => e === 'retardo').length
  const faltas     = Object.values(estados).filter(e => e === 'falta').length
  const total      = alumnos.length
  const pctAsist   = total > 0 ? Math.round((presentes / total) * 100) : 0

  const fechaDisplay = new Date(fecha + 'T12:00:00').toLocaleDateString('es-MX', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  })

  return (
    <Layout>
      <style jsx>{`
        .wrapper { padding: 2rem; max-width: 1400px; margin: 0 auto; }

        /* Barra de filtros */
        .filters-bar {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 0.75rem;
          background: #f8fafc;
          padding: 0.75rem 1.25rem;
          border-radius: 1.25rem;
          border: 1px solid #e2e8f0;
          margin-bottom: 1.75rem;
        }

        .filter-group {
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }

        .filter-label {
          font-size: 0.6rem;
          font-weight: 900;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          color: #94a3b8;
          white-space: nowrap;
        }

        .filter-select {
          background: transparent;
          border: none;
          outline: none;
          font-size: 0.875rem;
          font-weight: 700;
          color: #1e293b;
          cursor: pointer;
        }

        .filter-divider {
          width: 1px;
          height: 1.5rem;
          background: #e2e8f0;
        }

        .search-input {
          background: transparent;
          border: none;
          outline: none;
          font-size: 0.875rem;
          color: #1e293b;
          min-width: 160px;
        }

        /* Resumen de contadores */
        .counters {
          display: flex;
          gap: 1rem;
          margin-bottom: 2rem;
          flex-wrap: wrap;
        }

        .counter-chip {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.5rem 1rem;
          border-radius: 0.875rem;
          font-size: 0.75rem;
          font-weight: 900;
          border: 1px solid transparent;
          transition: all 0.2s;
          cursor: pointer;
        }

        .counter-chip.verde  { background: #ecfdf5; color: #059669; border-color: #a7f3d0; }
        .counter-chip.ambar  { background: #fffbeb; color: #d97706; border-color: #fde68a; }
        .counter-chip.rojo   { background: #fef2f2; color: #dc2626; border-color: #fecaca; }
        .counter-chip.gris   { background: #f8fafc; color: #64748b; border-color: #e2e8f0; }

        .counter-chip:hover  { transform: translateY(-1px); }

        .counter-dot {
          width: 0.5rem;
          height: 0.5rem;
          border-radius: 50%;
        }

        /* Grid de tarjetas */
        .alumnos-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
          gap: 1.5rem;
        }

        /* Tarjeta alumno */
        .student-card {
          background: white;
          border-radius: 2rem;
          padding: 1.75rem 1.25rem 1.25rem;
          border: 1px solid #f1f5f9;
          display: flex;
          flex-direction: column;
          align-items: center;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
          position: relative;
          overflow: hidden;
          box-shadow: 0 4px 6px -1px rgba(0,0,0,0.02);
        }

        .student-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 16px 24px -5px rgba(0,0,0,0.06);
        }

        .student-card.presente { border-color: #d1fae5; }
        .student-card.retardo  { border-color: #fde68a; }
        .student-card.falta    { border-color: #fecaca; }

        /* Barra lateral de color */
        .estado-bar {
          position: absolute;
          top: 0; left: 0; right: 0;
          height: 4px;
          border-radius: 2rem 2rem 0 0;
        }

        .estado-bar.presente { background: linear-gradient(90deg, #10b981, #059669); }
        .estado-bar.retardo  { background: linear-gradient(90deg, #fbbf24, #d97706); }
        .estado-bar.falta    { background: linear-gradient(90deg, #f87171, #dc2626); }

        /* Avatar */
        .avatar {
          width: 4.5rem;
          height: 4.5rem;
          border-radius: 1.25rem;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 1.4rem;
          font-weight: 900;
          margin-bottom: 1rem;
          transition: all 0.3s;
        }

        .avatar.presente { background: linear-gradient(135deg, #10b981 0%, #064e3b 100%); color: white; box-shadow: 0 8px 16px -4px rgba(16,185,129,0.35); }
        .avatar.retardo  { background: linear-gradient(135deg, #fbbf24 0%, #92400e 100%); color: white; box-shadow: 0 8px 16px -4px rgba(251,191,36,0.35); }
        .avatar.falta    { background: linear-gradient(135deg, #f87171 0%, #991b1b 100%); color: white; box-shadow: 0 8px 16px -4px rgba(248,113,113,0.35); }

        /* Toggle de estado */
        .toggle-group {
          display: grid;
          grid-template-columns: 1fr 1fr 1fr;
          width: 100%;
          gap: 0.35rem;
          background: #f8fafc;
          padding: 0.35rem;
          border-radius: 0.875rem;
          margin-top: 1rem;
        }

        .toggle-btn {
          padding: 0.5rem 0;
          border-radius: 0.6rem;
          font-size: 0.65rem;
          font-weight: 900;
          letter-spacing: 0.05em;
          transition: all 0.2s;
          border: none;
          cursor: pointer;
          background: transparent;
          color: #94a3b8;
        }

        .toggle-btn.active-presente { background: white; color: #059669; box-shadow: 0 2px 6px rgba(16,185,129,0.15); }
        .toggle-btn.active-retardo  { background: white; color: #d97706; box-shadow: 0 2px 6px rgba(251,191,36,0.15); }
        .toggle-btn.active-falta    { background: white; color: #dc2626; box-shadow: 0 2px 6px rgba(248,113,113,0.15); }

        .toggle-btn:hover:not([class*="active"]) { background: white; color: #64748b; }

        /* Barra de progreso asistencia */
        .progress-bar-bg {
          width: 100%;
          height: 4px;
          background: #f1f5f9;
          border-radius: 999px;
          overflow: hidden;
          margin-top: 0.5rem;
        }

        .progress-bar-fill {
          height: 100%;
          background: linear-gradient(90deg, #10b981, #059669);
          border-radius: 999px;
          transition: width 0.5s ease;
        }

        /* Paginación */
        .pagination-btn {
          width: 2.25rem;
          height: 2.25rem;
          border-radius: 0.75rem;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 700;
          font-size: 0.875rem;
          transition: all 0.2s;
          border: 1px solid #e2e8f0;
          background: white;
          cursor: pointer;
          color: #475569;
        }

        .pagination-btn:hover  { background: #f1f5f9; }
        .pagination-btn.active { background: #1B4332; color: white; border-color: #1B4332; }
        .pagination-btn:disabled { opacity: 0.4; cursor: not-allowed; }

        /* Toast */
        .toast {
          position: fixed;
          bottom: 2rem;
          left: 50%;
          transform: translateX(-50%);
          padding: 0.875rem 1.5rem;
          border-radius: 1.25rem;
          font-size: 0.875rem;
          font-weight: 700;
          color: white;
          display: flex;
          align-items: center;
          gap: 0.75rem;
          box-shadow: 0 20px 40px rgba(0,0,0,0.15);
          z-index: 9999;
          animation: slideUp 0.3s ease;
        }

        @keyframes slideUp {
          from { opacity: 0; transform: translateX(-50%) translateY(1rem); }
          to   { opacity: 1; transform: translateX(-50%) translateY(0); }
        }

        /* Estado vacío */
        .empty-state {
          grid-column: 1 / -1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 5rem 2rem;
          text-align: center;
        }
      `}</style>

      <div className="wrapper">

        {/* ── HEADER ── */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 gap-4">
          <div>
            <h1 className="text-4xl font-black text-slate-900 tracking-tight">Pase de Asistencia</h1>
            <p className="text-slate-500 font-bold text-base mt-1 capitalize">
              {fechaDisplay} <span className="text-emerald-600 mx-2">•</span> {alumnos.length} Estudiantes
            </p>
            {alumnos.length > 0 && (
              <>
                <div className="flex items-center gap-2 mt-2">
                  <span className="text-xs font-black text-emerald-700">{pctAsist}% asistencia</span>
                  <div className="progress-bar-bg" style={{ width: '120px' }}>
                    <div className="progress-bar-fill" style={{ width: `${pctAsist}%` }} />
                  </div>
                </div>
              </>
            )}
          </div>

          <button
            onClick={guardar}
            disabled={guardando || !grupSel}
            className="bg-[#1B4332] hover:bg-[#2d6a4f] disabled:opacity-50 text-white px-8 py-3.5 rounded-2xl font-bold flex items-center gap-3 shadow-lg transition-all active:scale-95"
          >
            {guardando ? (
              <>
                <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                Guardando...
              </>
            ) : (
              <>
                <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path d="M5 13l4 4L19 7" />
                </svg>
                Finalizar Registro
              </>
            )}
          </button>
        </div>

        {/* ── FILTROS ── */}
        <div className="filters-bar">
          <svg width="16" height="16" fill="none" stroke="#94a3b8" strokeWidth="2.5" viewBox="0 0 24 24">
            <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            placeholder="Buscar alumno o matrícula..."
            className="search-input"
            value={busqueda}
            onChange={e => { setBusqueda(e.target.value); setPagina(1) }}
          />

          <div className="filter-divider" />

          <div className="filter-group">
            <span className="filter-label">Grupo</span>
            <select
              className="filter-select"
              value={grupSel}
              onChange={e => { setGrupSel(e.target.value); cargarAlumnos(e.target.value) }}
            >
              <option value="">Todos los Grupos</option>
              {grupos.map(g => <option key={g.id_grupo} value={g.id_grupo}>{g.nombre_grupo}</option>)}
            </select>
          </div>

          <div className="filter-divider" />

          <div className="filter-group">
            <span className="filter-label">Materia</span>
            <select
              className="filter-select"
              value={materiaSel}
              onChange={e => setMateriaSel(e.target.value)}
            >
              <option value="">General</option>
              {materias.map(m => <option key={m.id_materia} value={m.id_materia}>{m.nombre_materia}</option>)}
            </select>
          </div>

          <div className="filter-divider" />

          <div className="filter-group">
            <span className="filter-label">Fecha</span>
            <input
              type="date"
              value={fecha}
              max={hoyISO}
              onChange={e => cambiarFecha(e.target.value)}
              className="filter-select"
            />
          </div>
        </div>

        {/* ── CONTADORES + ACCIONES RÁPIDAS ── */}
        {alumnos.length > 0 && (
          <div className="counters">
            <button className="counter-chip gris" onClick={() => {}}>
              <span className="counter-dot" style={{ background: '#94a3b8' }} />
              {total} Total
            </button>
            <button className="counter-chip verde" onClick={() => marcarTodos('presente')}>
              <span className="counter-dot" style={{ background: '#10b981' }} />
              {presentes} Presentes — <span className="font-black ml-1">Marcar todos ✓</span>
            </button>
            <button className="counter-chip ambar" onClick={() => marcarTodos('retardo')}>
              <span className="counter-dot" style={{ background: '#f59e0b' }} />
              {retardos} Retardos — <span className="font-black ml-1">Marcar todos</span>
            </button>
            <button className="counter-chip rojo" onClick={() => marcarTodos('falta')}>
              <span className="counter-dot" style={{ background: '#ef4444' }} />
              {faltas} Faltas — <span className="font-black ml-1">Marcar todos</span>
            </button>
          </div>
        )}

        {/* ── GRID DE TARJETAS ── */}
        <div className="alumnos-grid">
          {alumnosPagina.length === 0 ? (
            <div className="empty-state">
              {alumnos.length === 0 ? (
                <>
                  <div className="w-20 h-20 bg-slate-100 rounded-3xl flex items-center justify-center mb-4">
                    <svg width="36" height="36" fill="none" stroke="#94a3b8" strokeWidth="1.5" viewBox="0 0 24 24">
                      <path d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  </div>
                  <p className="text-lg font-black text-slate-400">Selecciona un grupo para comenzar</p>
                  <p className="text-sm text-slate-300 font-medium mt-1">Elige un grupo en el filtro de arriba</p>
                </>
              ) : (
                <>
                  <p className="text-lg font-black text-slate-400">Sin resultados para "{busqueda}"</p>
                  <p className="text-sm text-slate-300 font-medium mt-1">Intenta con otro nombre o matrícula</p>
                </>
              )}
            </div>
          ) : (
            alumnosPagina.map((a) => {
              const estado = estados[a.id_alumno] || 'presente'
              return (
                <div key={a.id_alumno} className={`student-card ${estado}`}>
                  <div className={`estado-bar ${estado}`} />

                  <div className={`avatar ${estado}`}>
                    {a.nombre?.[0]}{a.apellido?.[0]}
                  </div>

                  <h3 className="text-sm font-black text-slate-800 uppercase tracking-tight leading-tight text-center">
                    {a.nombre}<br />
                    <span className="text-slate-400 font-bold text-xs">{a.apellido}</span>
                  </h3>

                  <div className="mt-2 bg-slate-50 px-3 py-1 rounded-lg">
                    <p className="text-[9px] font-black text-slate-400 tracking-widest">
                      MATRÍCULA: {String(a.id_alumno).padStart(6, '0')}
                    </p>
                  </div>

                  <div className="toggle-group">
                    <button
                      className={`toggle-btn ${estado === 'presente' ? 'active-presente' : ''}`}
                      onClick={() => toggleEstado(a.id_alumno, 'presente')}
                    >
                      ✓ PRES
                    </button>
                    <button
                      className={`toggle-btn ${estado === 'retardo' ? 'active-retardo' : ''}`}
                      onClick={() => toggleEstado(a.id_alumno, 'retardo')}
                    >
                      ⏱ RET
                    </button>
                    <button
                      className={`toggle-btn ${estado === 'falta' ? 'active-falta' : ''}`}
                      onClick={() => toggleEstado(a.id_alumno, 'falta')}
                    >
                      ✕ FALT
                    </button>
                  </div>

                  {estado === 'falta' && (
                    <button
                      onClick={() => abrirJustificacion(a)}
                      className="mt-2 w-full text-xs font-bold py-1.5 rounded-lg transition-all"
                      style={{
                        background: justificaciones[a.id_alumno] ? '#ecfdf5' : '#fef2f2',
                        color: justificaciones[a.id_alumno] ? '#059669' : '#dc2626',
                        border: `1px solid ${justificaciones[a.id_alumno] ? '#a7f3d0' : '#fecaca'}`,
                      }}
                    >
                      {justificaciones[a.id_alumno] ? '✓ Justificada' : 'Justificar falta'}
                    </button>
                  )}
                </div>
              )
            })
          )}
        </div>

        {/* ── PAGINACIÓN ── */}
        {totalPaginas > 1 && (
          <div className="flex justify-center items-center gap-2 mt-10">
            <button
              className="pagination-btn"
              disabled={pagina === 1}
              onClick={() => setPagina(p => p - 1)}
            >‹</button>
            {Array.from({ length: totalPaginas }, (_, i) => i + 1).map(n => (
              <button
                key={n}
                className={`pagination-btn ${pagina === n ? 'active' : ''}`}
                onClick={() => setPagina(n)}
              >{n}</button>
            ))}
            <button
              className="pagination-btn"
              disabled={pagina === totalPaginas}
              onClick={() => setPagina(p => p + 1)}
            >›</button>
          </div>
        )}

        {/* ── MODAL JUSTIFICACIÓN ── */}
        {modalJustificacion.abierto && (
          <div
            style={{
              position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.5)',
              backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center',
              justifyContent: 'center', zIndex: 9999, padding: '1rem',
            }}
            onClick={(e) => { if (e.target === e.currentTarget) setModalJustificacion({ abierto: false, idAlumno: null, nombre: '' }) }}
          >
            <div style={{
              background: 'white', width: '100%', maxWidth: '480px', borderRadius: '2rem',
              overflow: 'hidden', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)',
            }}>
              <div style={{ padding: '1.75rem 2rem 1.25rem', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h2 style={{ fontSize: '1.25rem', fontWeight: 900, color: '#1e293b' }}>Justificar Inasistencia</h2>
                  <p style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500, marginTop: '0.25rem' }}>{modalJustificacion.nombre} - {fecha}</p>
                </div>
                <button
                  onClick={() => setModalJustificacion({ abierto: false, idAlumno: null, nombre: '' })}
                  style={{ padding: '0.5rem', borderRadius: '0.75rem', border: 'none', background: '#f1f5f9', cursor: 'pointer', color: '#94a3b8', fontSize: '1.2rem' }}
                >✕</button>
              </div>

              <div style={{ padding: '1.5rem 2rem' }}>
                <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em', color: '#94a3b8', marginBottom: '0.75rem' }}>
                  Motivo de la justificación
                </label>
                <select
                  style={{ width: '100%', padding: '0.75rem 1rem', border: '1px solid #e2e8f0', borderRadius: '0.75rem', fontSize: '0.875rem', fontWeight: 600, color: '#1e293b', marginBottom: '0.75rem', outline: 'none' }}
                  onChange={e => setTextoJustificacion(e.target.value)}
                  value={['Cita médica', 'Enfermedad', 'Asunto familiar', 'Trámite oficial'].includes(textoJustificacion) ? textoJustificacion : ''}
                >
                  <option value="">Seleccionar motivo...</option>
                  <option value="Cita médica">Cita médica</option>
                  <option value="Enfermedad">Enfermedad</option>
                  <option value="Asunto familiar">Asunto familiar</option>
                  <option value="Trámite oficial">Trámite oficial</option>
                </select>
                <textarea
                  placeholder="O escribe una justificación personalizada..."
                  value={['Cita médica', 'Enfermedad', 'Asunto familiar', 'Trámite oficial'].includes(textoJustificacion) ? '' : textoJustificacion}
                  onChange={e => setTextoJustificacion(e.target.value)}
                  rows={3}
                  style={{ width: '100%', padding: '0.75rem 1rem', border: '1px solid #e2e8f0', borderRadius: '0.75rem', fontSize: '0.875rem', color: '#1e293b', resize: 'none', outline: 'none', fontFamily: 'inherit' }}
                />
              </div>

              <div style={{ padding: '1.25rem 2rem', borderTop: '1px solid #f1f5f9', display: 'flex', gap: '0.75rem' }}>
                <button
                  onClick={guardarJustificacion}
                  disabled={!textoJustificacion.trim()}
                  style={{
                    flex: 1, background: textoJustificacion.trim() ? '#1B4332' : '#94a3b8', color: 'white',
                    padding: '0.875rem', borderRadius: '1rem', fontWeight: 700, border: 'none', cursor: textoJustificacion.trim() ? 'pointer' : 'not-allowed', fontSize: '0.875rem',
                  }}
                >
                  Guardar Justificación
                </button>
                <button
                  onClick={() => setModalJustificacion({ abierto: false, idAlumno: null, nombre: '' })}
                  style={{ padding: '0.875rem 1.5rem', background: '#f1f5f9', color: '#64748b', borderRadius: '1rem', fontWeight: 700, border: 'none', cursor: 'pointer', fontSize: '0.875rem' }}
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── TOAST ── */}
        {mensaje.texto && (
          <div
            className="toast"
            style={{ background: mensaje.tipo === 'ok' ? '#1B4332' : '#dc2626' }}
          >
            <div className="w-2 h-2 rounded-full bg-white animate-pulse" />
            {mensaje.texto}
          </div>
        )}

      </div>
    </Layout>
  )
}