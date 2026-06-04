import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import Layout from '../components/Layout'
import { useAuth } from '../context/AuthContext'
import { puedeEditar } from '../lib/permisos'

const BIMESTRES = [
  { nombre: '1er Bimestre', mesInicio: 8,  mesFin: 9  },
  { nombre: '2do Bimestre', mesInicio: 10, mesFin: 11 },
  { nombre: '3er Bimestre', mesInicio: 12, mesFin: 1  },
  { nombre: '4to Bimestre', mesInicio: 2,  mesFin: 3  },
  { nombre: '5to Bimestre', mesInicio: 4,  mesFin: 7  },
]

const getBimestreActualIdx = () => {
  const mes = new Date().getMonth() + 1
  if (mes >= 8  && mes <= 9)  return 0
  if (mes >= 10 && mes <= 11) return 1
  if (mes === 12 || mes === 1) return 2
  if (mes >= 2  && mes <= 3)  return 3
  return 4
}

const estadoBimestre = (idx) => {
  const actual = getBimestreActualIdx()
  if (idx < actual)  return 'cerrado'
  if (idx === actual) return 'activo'
  return 'pendiente'
}

const colorCal = (c) => {
  if (c >= 8) return { bg: '#ecfdf5', text: '#059669', label: 'Excelente' }
  if (c >= 7) return { bg: '#fffbeb', text: '#d97706', label: 'Aprobado'  }
  return         { bg: '#fff7ed', text: '#ea580c', label: 'En riesgo' }
}

const ITEMS_POR_PAGINA = 10

export default function Calificaciones() {
  const { rol, esEstudiante, esPadre, esDocente, idAlumnoPropio, idsAlumnosVinculados, gruposDocente } = useAuth()
  const [alumnos,        setAlumnos]        = useState([])
  const [materias,       setMaterias]       = useState([])
  const [grupos,         setGrupos]         = useState([])
  const [calificaciones, setCalificaciones] = useState([])
  const [alumnoSel,      setAlumnoSel]      = useState('')
  const [materiaSel,     setMateriaSel]     = useState('')
  const [grupoFiltro,    setGrupoFiltro]    = useState('')
  const [filtroBimestre, setFiltroBimestre] = useState('')
  const [busqueda,       setBusqueda]       = useState('')
  const [calificacion,   setCalificacion]   = useState('')
  const [mensaje,        setMensaje]        = useState({ texto: '', tipo: '' })
  const [guardando,      setGuardando]      = useState(false)
  const [pagina,         setPagina]         = useState(1)

  const bimestreActualIdx = getBimestreActualIdx()
  const bimestreActual    = BIMESTRES[bimestreActualIdx].nombre
  const puedeCapturar     = puedeEditar(rol, 'calificaciones')

  useEffect(() => { cargarDatos() }, [])

  const cargarDatos = async () => {
    // Optimización: queries filtradas según rol
    if (esEstudiante && idAlumnoPropio) {
      // Estudiante: solo sus calificaciones
      const [calsRes, materiasRes] = await Promise.all([
        supabase.from('calificacion')
          .select('*, alumno(nombre,apellido), materia(nombre_materia)')
          .eq('id_alumno', idAlumnoPropio)
          .order('id_calificacion', { ascending: false }),
        supabase.from('materia').select('*').order('nombre_materia'),
      ])
      setCalificaciones(calsRes.data || [])
      setMaterias(materiasRes.data || [])
      setAlumnos([])
      setGrupos([])
    } else if (esPadre && idsAlumnosVinculados.length > 0) {
      // Padre: solo calificaciones de sus hijos
      const [calsRes, materiasRes] = await Promise.all([
        supabase.from('calificacion')
          .select('*, alumno(nombre,apellido), materia(nombre_materia)')
          .in('id_alumno', idsAlumnosVinculados)
          .order('id_calificacion', { ascending: false }),
        supabase.from('materia').select('*').order('nombre_materia'),
      ])
      setCalificaciones(calsRes.data || [])
      setMaterias(materiasRes.data || [])
      setAlumnos([])
      setGrupos([])
    } else if (esDocente && gruposDocente.length > 0) {
      const idsGrupos = gruposDocente.map(g => g.id_grupo)
      const [alumnosRes, materiasRes, gruposRes] = await Promise.all([
        supabase.from('alumno').select('*, grupo(nombre_grupo)').in('id_grupo', idsGrupos).order('apellido'),
        supabase.from('materia').select('*').order('nombre_materia'),
        supabase.from('grupo').select('*').in('id_grupo', idsGrupos).order('nombre_grupo'),
      ])
      const idsAlumnos = (alumnosRes.data || []).map(a => a.id_alumno)
      let cals = []
      if (idsAlumnos.length > 0) {
        const { data } = await supabase.from('calificacion')
          .select('*, alumno(nombre,apellido), materia(nombre_materia)')
          .in('id_alumno', idsAlumnos)
          .order('id_calificacion', { ascending: false })
          .limit(500)
        cals = data || []
      }
      setAlumnos(alumnosRes.data || [])
      setMaterias(materiasRes.data || [])
      setCalificaciones(cals)
      setGrupos(gruposRes.data || [])
    } else {
      // Admin/Coordinador/Secretaria: todos los datos con limit
      const [alumnosRes, materiasRes, calsRes, gruposRes] = await Promise.all([
        supabase.from('alumno').select('*, grupo(nombre_grupo)').order('apellido'),
        supabase.from('materia').select('*').order('nombre_materia'),
        supabase.from('calificacion')
          .select('*, alumno(nombre,apellido), materia(nombre_materia)')
          .order('id_calificacion', { ascending: false })
          .limit(200),
        supabase.from('grupo').select('*').order('nombre_grupo'),
      ])
      setAlumnos(alumnosRes.data        || [])
      setMaterias(materiasRes.data      || [])
      setCalificaciones(calsRes.data    || [])
      setGrupos(gruposRes.data          || [])
    }
  }

  const alumnosFiltrados = grupoFiltro
    ? alumnos.filter(a => String(a.id_grupo) === String(grupoFiltro))
    : alumnos

  const calFiltradas = calificaciones.filter(c => {
    const nombre = `${c.alumno?.nombre} ${c.alumno?.apellido}`.toLowerCase()
    const cumpleBusqueda  = !busqueda       || nombre.includes(busqueda.toLowerCase()) || String(c.id_alumno).includes(busqueda)
    const cumpleBimestre  = !filtroBimestre || c.periodo === filtroBimestre
    return cumpleBusqueda && cumpleBimestre
  })

  const totalPaginas   = Math.ceil(calFiltradas.length / ITEMS_POR_PAGINA)
  const calPagina      = calFiltradas.slice((pagina - 1) * ITEMS_POR_PAGINA, pagina * ITEMS_POR_PAGINA)

  const promedio = calFiltradas.length
    ? (calFiltradas.reduce((s, c) => s + Number(c.calificacion), 0) / calFiltradas.length).toFixed(1)
    : '—'
  const aprobados  = calFiltradas.filter(c => c.calificacion >= 7).length
  const enRiesgo   = calFiltradas.filter(c => c.calificacion < 7).length

  const mostrarMensaje = (texto, tipo) => {
    setMensaje({ texto, tipo })
    setTimeout(() => setMensaje({ texto: '', tipo: '' }), 4000)
  }

  const guardar = async (e) => {
    e.preventDefault()
    if (!puedeCapturar) { mostrarMensaje('No tienes permiso para capturar calificaciones.', 'error'); return }
    const cal = Number(calificacion)
    if (!alumnoSel || !materiaSel)       { mostrarMensaje('Alumno y materia son obligatorios.',         'error'); return }
    if (isNaN(cal) || cal < 6 || cal > 10) { mostrarMensaje('La calificación debe ser entre 6 y 10.', 'error'); return }

    setGuardando(true)
    const { error: err } = await supabase.from('calificacion').insert([{
      id_calificacion: Math.floor(Math.random() * 2000000000) + 100000,
      id_alumno:  Number(alumnoSel),
      id_materia: Number(materiaSel),
      calificacion: cal,
      periodo: bimestreActual,
    }])
    setGuardando(false)

    if (err) { mostrarMensaje('Error al guardar: ' + err.message, 'error'); return }
    mostrarMensaje(`Calificación ${cal} guardada — ${bimestreActual}`, 'ok')
    setCalificacion(''); setAlumnoSel(''); setMateriaSel('')
    cargarDatos()
  }

  const eliminar = async (id) => {
    if (!puedeCapturar) return
    if (!confirm('¿Borrar esta calificación? Esta acción no se puede deshacer.')) return
    await supabase.from('calificacion').delete().eq('id_calificacion', id)
    cargarDatos()
  }

  const inputClass = 'w-full px-4 py-3 bg-slate-50 rounded-xl border border-slate-200 outline-none transition-all focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 text-sm font-medium text-slate-800'

  return (
    <Layout>
      <style jsx>{`
        .wrapper { padding: 2rem; max-width: 1400px; margin: 0 auto; }

        /* Bimestres */
        .bimestres-grid {
          display: grid;
          grid-template-columns: repeat(5, 1fr);
          gap: 1rem;
          margin-bottom: 2rem;
        }

        .bimestre-card {
          border-radius: 1.5rem;
          padding: 1.25rem 1rem;
          text-align: center;
          border: 1px solid transparent;
          transition: all 0.2s;
          position: relative;
          overflow: hidden;
        }

        .bimestre-card.activo {
          background: white;
          border-color: #10b981;
          box-shadow: 0 8px 24px -4px rgba(16,185,129,0.15);
        }

        .bimestre-card.activo::before {
          content: '';
          position: absolute;
          top: 0; left: 0; right: 0;
          height: 3px;
          background: linear-gradient(90deg, #10b981, #064e3b);
          border-radius: 1.5rem 1.5rem 0 0;
        }

        .bimestre-card.cerrado {
          background: #f8fafc;
          border-color: #f1f5f9;
          opacity: 0.7;
        }

        .bimestre-card.pendiente {
          background: white;
          border-color: #e2e8f0;
        }

        .bimestre-nombre {
          font-size: 0.7rem;
          font-weight: 900;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          margin-bottom: 0.5rem;
        }

        .badge-estado {
          display: inline-flex;
          align-items: center;
          gap: 0.3rem;
          font-size: 0.65rem;
          font-weight: 900;
          padding: 0.25rem 0.75rem;
          border-radius: 999px;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }

        /* Panel de captura */
        .panel-card {
          background: white;
          border-radius: 2rem;
          border: 1px solid #f1f5f9;
          box-shadow: 0 4px 6px -1px rgba(0,0,0,0.02);
          overflow: hidden;
          margin-bottom: 1.5rem;
        }

        .panel-header {
          padding: 1.5rem 1.75rem 1.25rem;
          border-bottom: 1px solid #f8fafc;
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .panel-title {
          font-size: 1rem;
          font-weight: 900;
          color: #0f172a;
          display: flex;
          align-items: center;
          gap: 0.75rem;
        }

        .panel-title-bar {
          width: 3px;
          height: 1.25rem;
          background: linear-gradient(180deg, #10b981, #064e3b);
          border-radius: 999px;
        }

        .panel-body { padding: 1.75rem; }

        /* Resumen stats */
        .stats-row {
          display: flex;
          gap: 1rem;
          margin-bottom: 1.5rem;
          flex-wrap: wrap;
        }

        .stat-chip {
          flex: 1;
          min-width: 100px;
          background: #f8fafc;
          border-radius: 1rem;
          padding: 1rem;
          text-align: center;
          border: 1px solid #f1f5f9;
        }

        /* Filtros tabla */
        .filters-bar {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 0.75rem;
          background: #f8fafc;
          padding: 0.75rem 1.25rem;
          border-radius: 1.25rem;
          border: 1px solid #e2e8f0;
          margin-bottom: 1.5rem;
        }

        .filter-divider { width: 1px; height: 1.5rem; background: #e2e8f0; }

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

        /* Tabla */
        .tabla-wrapper { overflow-x: auto; }

        table { width: 100%; border-collapse: collapse; }

        thead tr {
          border-bottom: 1px solid #f1f5f9;
        }

        thead th {
          padding: 0.75rem 1.25rem;
          text-align: left;
          font-size: 0.6rem;
          font-weight: 900;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          color: #94a3b8;
        }

        tbody tr {
          border-bottom: 1px solid #f8fafc;
          transition: background 0.15s;
        }

        tbody tr:hover { background: #fafafa; }
        tbody tr:last-child { border-bottom: none; }

        tbody td { padding: 0.9rem 1.25rem; }

        /* Avatar mini */
        .avatar-mini {
          width: 2rem;
          height: 2rem;
          background: linear-gradient(135deg, #10b981 0%, #064e3b 100%);
          border-radius: 0.5rem;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-size: 0.6rem;
          font-weight: 900;
          flex-shrink: 0;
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

        .pagination-btn:hover   { background: #f1f5f9; }
        .pagination-btn.active  { background: #1B4332; color: white; border-color: #1B4332; }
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

        @media (max-width: 768px) {
          .bimestres-grid { grid-template-columns: repeat(3, 1fr); }
        }

        @media (max-width: 480px) {
          .bimestres-grid { grid-template-columns: 1fr 1fr; }
        }
      `}</style>

      <div className="wrapper">

        {/* ── HEADER ── */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 gap-4">
          <div>
            <h1 className="text-4xl font-black text-slate-900 tracking-tight">Calificaciones</h1>
            <p className="text-slate-500 font-bold text-base mt-1">
              {puedeCapturar ? 'Captura y consulta por bimestre' : 'Consulta por bimestre'}
              <span className="text-emerald-600 mx-2">•</span>
              Ciclo 2025–2026
              {(esEstudiante || esPadre) && (
                <span className="text-slate-400 ml-2">(Solo lectura)</span>
              )}
            </p>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 rounded-2xl border border-emerald-100 bg-emerald-50">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-emerald-700 text-xs font-black uppercase tracking-widest">
              {bimestreActual} Activo
            </span>
          </div>
        </div>

        {/* ── BIMESTRES ── */}
        <div className="bimestres-grid">
          {BIMESTRES.map((b, idx) => {
            const estado = estadoBimestre(idx)
            return (
              <div key={b.nombre} className={`bimestre-card ${estado}`}>
                <p className="bimestre-nombre" style={{
                  color: estado === 'activo' ? '#059669' : estado === 'cerrado' ? '#94a3b8' : '#64748b'
                }}>
                  {b.nombre}
                </p>

                {estado === 'activo' && (
                  <span className="badge-estado" style={{ background: '#ecfdf5', color: '#059669' }}>
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981', display: 'inline-block' }} />
                    Activo
                  </span>
                )}
                {estado === 'cerrado' && (
                  <span className="badge-estado" style={{ background: '#f1f5f9', color: '#94a3b8' }}>
                    <svg width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                    Cerrado
                  </span>
                )}
                {estado === 'pendiente' && (
                  <span className="badge-estado" style={{ background: '#f8fafc', color: '#94a3b8' }}>
                    Pendiente
                  </span>
                )}
              </div>
            )
          })}
        </div>

        {/* ── FORMULARIO CAPTURA (solo roles con permiso) ── */}
        {puedeCapturar && (
          <div className="panel-card">
            <div className="panel-header">
              <div className="panel-title">
                <div className="panel-title-bar" />
                Capturar Calificación
              </div>
              <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-100">
                {bimestreActual}
              </span>
            </div>

            <div className="panel-body">
              <form onSubmit={guardar} noValidate>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">

                  <div>
                    <label className="block text-xs font-black uppercase tracking-widest text-slate-400 mb-1.5">
                      Filtrar por Grupo
                    </label>
                    <select
                      value={grupoFiltro}
                      onChange={e => { setGrupoFiltro(e.target.value); setAlumnoSel('') }}
                      className={inputClass}
                    >
                      <option value="">Todos los grupos</option>
                      {grupos.map(g => <option key={g.id_grupo} value={g.id_grupo}>{g.nombre_grupo}</option>)}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-black uppercase tracking-widest text-slate-400 mb-1.5">
                      Alumno <span className="text-red-400">*</span>
                    </label>
                    <select
                      value={alumnoSel}
                      onChange={e => setAlumnoSel(e.target.value)}
                      className={inputClass}
                    >
                      <option value="">Selecciona un alumno...</option>
                      {alumnosFiltrados.map(a => (
                        <option key={a.id_alumno} value={a.id_alumno}>
                          [{a.id_alumno}] {a.nombre} {a.apellido}{a.grupo?.nombre_grupo ? ` — ${a.grupo.nombre_grupo}` : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-black uppercase tracking-widest text-slate-400 mb-1.5">
                      Materia <span className="text-red-400">*</span>
                    </label>
                    <select
                      value={materiaSel}
                      onChange={e => setMateriaSel(e.target.value)}
                      className={inputClass}
                    >
                      <option value="">Selecciona una materia...</option>
                      {materias.map(m => <option key={m.id_materia} value={m.id_materia}>{m.nombre_materia}</option>)}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-black uppercase tracking-widest text-slate-400 mb-1.5">
                      Calificación <span className="text-red-400">*</span>
                    </label>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      {[6, 7, 8, 9, 10].map(n => {
                        const selected = calificacion === String(n)
                        const color = n >= 8 ? { bg: '#ecfdf5', border: '#a7f3d0', text: '#059669', activeBg: '#059669' }
                          : n >= 7 ? { bg: '#fffbeb', border: '#fde68a', text: '#d97706', activeBg: '#d97706' }
                          : { bg: '#fff7ed', border: '#fed7aa', text: '#ea580c', activeBg: '#ea580c' }
                        return (
                          <button
                            key={n}
                            type="button"
                            onClick={() => setCalificacion(String(n))}
                            style={{
                              flex: 1, padding: '0.75rem 0', borderRadius: '1rem',
                              fontSize: '1.25rem', fontWeight: 900, cursor: 'pointer',
                              transition: 'all 0.2s',
                              background: selected ? color.activeBg : color.bg,
                              color: selected ? 'white' : color.text,
                              border: `2px solid ${selected ? color.activeBg : color.border}`,
                              transform: selected ? 'scale(1.08)' : 'scale(1)',
                              boxShadow: selected ? `0 4px 12px ${color.activeBg}40` : 'none',
                            }}
                          >
                            {n}
                          </button>
                        )
                      })}
                    </div>
                    {calificacion && (
                      <p className="mt-2 text-xs font-black text-center" style={{
                        color: Number(calificacion) >= 8 ? '#059669' : Number(calificacion) >= 7 ? '#d97706' : '#ea580c'
                      }}>
                        {Number(calificacion) >= 8 ? 'Excelente' : Number(calificacion) >= 7 ? 'Aprobado' : 'En riesgo'}
                      </p>
                    )}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={guardando}
                  className="w-full bg-[#1B4332] hover:bg-[#2d6a4f] disabled:opacity-60 text-white py-3.5 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all active:scale-[0.99]"
                >
                  {guardando ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                      Guardando...
                    </>
                  ) : (
                    <>
                      <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                        <path d="M5 13l4 4L19 7" />
                      </svg>
                      Guardar Calificación — {bimestreActual}
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* ── HISTORIAL ── */}
        <div className="panel-card">
          <div className="panel-header">
            <div className="panel-title">
              <div className="panel-title-bar" />
              {esEstudiante ? 'Mis Calificaciones' : esPadre ? 'Calificaciones de mi hijo/a' : 'Historial de Calificaciones'}
            </div>
            <span className="text-xs font-black text-slate-400 uppercase tracking-widest">
              {calFiltradas.length} registros
            </span>
          </div>

          <div className="panel-body" style={{ paddingBottom: '1rem' }}>

            {/* Stats rápidos */}
            {calificaciones.length > 0 && (
              <div className="stats-row">
                <div className="stat-chip">
                  <p className="text-2xl font-black text-slate-800">{promedio}</p>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-0.5">Promedio</p>
                </div>
                <div className="stat-chip">
                  <p className="text-2xl font-black text-emerald-600">{aprobados}</p>
                  <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest mt-0.5">Aprobados</p>
                </div>
                <div className="stat-chip">
                  <p className="text-2xl font-black text-orange-500">{enRiesgo}</p>
                  <p className="text-[10px] font-black text-orange-400 uppercase tracking-widest mt-0.5">En Riesgo</p>
                </div>
                <div className="stat-chip">
                  <p className="text-2xl font-black text-slate-800">{calificaciones.length}</p>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-0.5">Total</p>
                </div>
              </div>
            )}

            {/* Filtros */}
            <div className="filters-bar">
              <svg width="16" height="16" fill="none" stroke="#94a3b8" strokeWidth="2.5" viewBox="0 0 24 24">
                <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                placeholder="Buscar alumno..."
                value={busqueda}
                onChange={e => { setBusqueda(e.target.value); setPagina(1) }}
                style={{ background: 'transparent', border: 'none', outline: 'none', fontSize: '0.875rem', color: '#1e293b', minWidth: 140 }}
              />
              <div className="filter-divider" />
              <span className="filter-label">Bimestre</span>
              <select
                className="filter-select"
                value={filtroBimestre}
                onChange={e => { setFiltroBimestre(e.target.value); setPagina(1) }}
              >
                <option value="">Todos</option>
                {BIMESTRES.map(b => <option key={b.nombre} value={b.nombre}>{b.nombre}</option>)}
              </select>
            </div>

            {/* Tabla */}
            <div className="tabla-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Matrícula</th>
                    <th>Alumno</th>
                    <th>Materia</th>
                    <th>Bimestre</th>
                    <th>Calificación</th>
                    {puedeCapturar && <th>Acción</th>}
                  </tr>
                </thead>
                <tbody>
                  {calPagina.length === 0 ? (
                    <tr>
                      <td colSpan={puedeCapturar ? 6 : 5} style={{ textAlign: 'center', padding: '3rem', color: '#94a3b8' }}>
                        <div>
                          <p style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>📋</p>
                          <p style={{ fontWeight: 700, fontSize: '0.875rem' }}>Sin calificaciones registradas</p>
                          <p style={{ fontSize: '0.75rem', marginTop: '0.25rem' }}>
                            {busqueda || filtroBimestre ? 'Intenta con otro filtro' : puedeCapturar ? 'Agrega la primera calificación arriba' : 'No hay calificaciones disponibles'}
                          </p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    calPagina.map(c => {
                      const { bg, text, label } = colorCal(c.calificacion)
                      return (
                        <tr key={c.id_calificacion}>
                          <td>
                            <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#64748b', background: '#f1f5f9', padding: '0.2rem 0.5rem', borderRadius: '0.4rem' }}>
                              {c.id_alumno}
                            </span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                              <div className="avatar-mini">
                                {c.alumno?.nombre?.[0]}{c.alumno?.apellido?.[0]}
                              </div>
                              <span style={{ fontWeight: 700, fontSize: '0.875rem', color: '#1e293b' }}>
                                {c.alumno?.nombre} {c.alumno?.apellido}
                              </span>
                            </div>
                          </td>
                          <td style={{ fontSize: '0.875rem', color: '#475569', fontWeight: 600 }}>
                            {c.materia?.nombre_materia}
                          </td>
                          <td>
                            <span style={{
                              fontSize: '0.65rem', fontWeight: 900, textTransform: 'uppercase',
                              letterSpacing: '0.05em', color: '#94a3b8',
                              background: '#f8fafc', padding: '0.25rem 0.6rem',
                              borderRadius: '0.5rem'
                            }}>
                              {c.periodo}
                            </span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                              <span style={{
                                background: bg, color: text,
                                padding: '0.3rem 0.75rem',
                                borderRadius: '0.6rem',
                                fontSize: '0.875rem', fontWeight: 900,
                                minWidth: '2.5rem', textAlign: 'center'
                              }}>
                                {c.calificacion}
                              </span>
                              <span style={{ fontSize: '0.65rem', fontWeight: 700, color: text }}>{label}</span>
                            </div>
                          </td>
                          {puedeCapturar && (
                            <td>
                              <button
                                onClick={() => eliminar(c.id_calificacion)}
                                style={{
                                  fontSize: '0.75rem', fontWeight: 700,
                                  color: '#ef4444', background: '#fef2f2',
                                  border: 'none', borderRadius: '0.5rem',
                                  padding: '0.35rem 0.75rem', cursor: 'pointer',
                                  transition: 'all 0.2s'
                                }}
                                onMouseOver={e => e.target.style.background = '#fee2e2'}
                                onMouseOut={e => e.target.style.background = '#fef2f2'}
                              >
                                Borrar
                              </button>
                            </td>
                          )}
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Paginación */}
            {totalPaginas > 1 && (
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', marginTop: '1.5rem' }}>
                <button className="pagination-btn" disabled={pagina === 1} onClick={() => setPagina(p => p - 1)}>‹</button>
                {Array.from({ length: totalPaginas }, (_, i) => i + 1).map(n => (
                  <button key={n} className={`pagination-btn ${pagina === n ? 'active' : ''}`} onClick={() => setPagina(n)}>{n}</button>
                ))}
                <button className="pagination-btn" disabled={pagina === totalPaginas} onClick={() => setPagina(p => p + 1)}>›</button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── TOAST ── */}
      {mensaje.texto && (
        <div className="toast" style={{ background: mensaje.tipo === 'ok' ? '#1B4332' : '#dc2626' }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'white', animation: 'pulse 1s infinite' }} />
          {mensaje.texto}
        </div>
      )}
    </Layout>
  )
}
