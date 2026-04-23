import { useEffect, useState, useMemo } from 'react'
import { supabase } from '../lib/supabase'
import Layout from '../components/Layout'

const ITEMS_POR_PAGINA = 8

export default function Asistencia() {
  const [alumnos, setAlumnos] = useState([])
  const [grupos, setGrupos] = useState([])
  const [materias, setMaterias] = useState([])
  const [grupSel, setGrupSel] = useState('')
  const [materiaSel, setMateriaSel] = useState('')
  const [fecha, setFecha] = useState(new Date().toISOString().split('T')[0])
  const [estados, setEstados] = useState({})
  const [guardando, setGuardando] = useState(false)
  const [mensaje, setMensaje] = useState({ texto: '', tipo: '' })
  const [pagina, setPagina] = useState(1)
  const [busqueda, setBusqueda] = useState('')

  useEffect(() => { cargarCatalogos() }, [])
  useEffect(() => { if (alumnos.length > 0) cargarAsistenciasDia() }, [fecha, alumnos])

  const cargarCatalogos = async () => {
    const [gruposRes, materiasRes] = await Promise.all([
      supabase.from('grupo').select('*').order('nombre_grupo'),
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
      id_asistencia: `${a.id_alumno}-${fecha}-${materiaSel || 'gral'}`,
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
              onChange={e => setFecha(e.target.value)}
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