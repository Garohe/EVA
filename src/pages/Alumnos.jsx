import { useEffect, useState, useMemo } from 'react'
import { supabase } from '../lib/supabase'
import Layout from '../components/Layout'

const ITEMS_POR_PAGINA = 8
const FORM_VACIO = {
  id_alumno: '',
  nombre: '',
  apellido_paterno: '',
  apellido_materno: '',
  fecha_nacimiento: '',
  direccion: '',
  id_grupo: '',
  curp: '',
  telefono_tutor: '',
  nombre_tutor: '',
  genero: '',
}

const CURRENT_YEAR = new Date().getFullYear()
const MIN_YEAR = CURRENT_YEAR - 15  // máximo 15 años
const MAX_YEAR = CURRENT_YEAR - 11  // mínimo 11 años

export default function Alumnos() {
  const [alumnos, setAlumnos] = useState([])
  const [grupos, setGrupos] = useState([])
  const [busqueda, setBusqueda] = useState('')
  const [filtroGrupo, setFiltroGrupo] = useState('')
  const [form, setForm] = useState(FORM_VACIO)
  const [modal, setModal] = useState({ abierto: false, editando: false })
  const [errores, setErrores] = useState({})
  const [cargando, setCargando] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [pagina, setPagina] = useState(1)

  useEffect(() => { cargarDatos() }, [])

  const cargarDatos = async () => {
    setCargando(true)
    const [resAlumnos, resGrupos] = await Promise.all([
      supabase.from('alumno').select('*, grupo(nombre_grupo)').order('apellido'),
      supabase.from('grupo').select('*').order('nombre_grupo'),
    ])
    setAlumnos(resAlumnos.data || [])
    setGrupos(resGrupos.data || [])
    setCargando(false)
  }

  const calcularEdad = (fecha) => {
    if (!fecha) return null
    const hoy = new Date(), nac = new Date(fecha)
    let edad = hoy.getFullYear() - nac.getFullYear()
    if (hoy.getMonth() - nac.getMonth() < 0 || (hoy.getMonth() === nac.getMonth() && hoy.getDate() < nac.getDate())) edad--
    return edad
  }

  const filtrados = useMemo(() => {
    return alumnos.filter(a => {
      const cumpleNombre = `${a.nombre} ${a.apellido}`.toLowerCase().includes(busqueda.toLowerCase())
      const cumpleGrupo = !filtroGrupo || String(a.id_grupo) === String(filtroGrupo)
      return cumpleNombre && cumpleGrupo
    })
  }, [alumnos, busqueda, filtroGrupo])

  const alumnosPagina = filtrados.slice((pagina - 1) * ITEMS_POR_PAGINA, pagina * ITEMS_POR_PAGINA)
  const totalPaginas = Math.ceil(filtrados.length / ITEMS_POR_PAGINA)

  const abrirEditar = (a) => {
    const p = (a.apellido || '').trim().split(' ')
    setForm({
      ...FORM_VACIO,
      ...a,
      apellido_paterno: p[0] || '',
      apellido_materno: p.slice(1).join(' ') || '',
      id_grupo: a.id_grupo || '',
    })
    setErrores({})
    setModal({ abierto: true, editando: true })
  }

  const abrirNuevo = () => {
    setForm(FORM_VACIO)
    setErrores({})
    setModal({ abierto: true, editando: false })
  }

  // ── Validaciones ──────────────────────────────────────────────
  const validar = () => {
    const e = {}

    if (!form.nombre.trim()) e.nombre = 'El nombre es obligatorio.'
    else if (!/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/.test(form.nombre)) e.nombre = 'Solo se permiten letras.'

    if (!form.apellido_paterno.trim()) e.apellido_paterno = 'El apellido paterno es obligatorio.'
    else if (!/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/.test(form.apellido_paterno)) e.apellido_paterno = 'Solo se permiten letras.'

    if (form.apellido_materno && !/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/.test(form.apellido_materno))
      e.apellido_materno = 'Solo se permiten letras.'

    if (!modal.editando && !form.id_alumno.trim()) {
      e.id_alumno = 'La matrícula es obligatoria.'
    } else if (!modal.editando && !/^\d+$/.test(form.id_alumno)) {
      e.id_alumno = 'La matrícula solo debe contener números.'
    }

    if (!form.fecha_nacimiento) {
      e.fecha_nacimiento = 'La fecha de nacimiento es obligatoria.'
    } else {
      const edad = calcularEdad(form.fecha_nacimiento)
      if (edad < 11 || edad > 15) e.fecha_nacimiento = 'El alumno debe tener entre 11 y 15 años.'
    }

    if (!form.id_grupo) e.id_grupo = 'El grupo es obligatorio.'

    if (!form.genero) e.genero = 'El género es obligatorio.'

    if (form.curp && !/^[A-Z]{4}\d{6}[HM][A-Z]{5}[A-Z0-9]\d$/.test(form.curp.toUpperCase()))
      e.curp = 'CURP inválida. Verifica el formato.'

    if (form.telefono_tutor && !/^\d{10}$/.test(form.telefono_tutor.replace(/\s/g, '')))
      e.telefono_tutor = 'El teléfono debe tener 10 dígitos.'

    return e
  }

  const guardar = async (e) => {
    e.preventDefault()
    const e_val = validar()
    if (Object.keys(e_val).length > 0) { setErrores(e_val); return }

    setGuardando(true)
    const apellidoFull = `${form.apellido_paterno.trim()} ${form.apellido_materno.trim()}`.trim()
    const payload = {
      nombre: form.nombre.trim(),
      apellido: apellidoFull,
      fecha_nacimiento: form.fecha_nacimiento,
      id_grupo: form.id_grupo || null,
      direccion: form.direccion?.trim() || null,
      curp: form.curp?.trim().toUpperCase() || null,
      telefono_tutor: form.telefono_tutor?.trim() || null,
      nombre_tutor: form.nombre_tutor?.trim() || null,
      genero: form.genero || null,
    }

    const { error: err } = modal.editando
      ? await supabase.from('alumno').update(payload).eq('id_alumno', form.id_alumno)
      : await supabase.from('alumno').insert([{ ...payload, id_alumno: Number(form.id_alumno) }])

    setGuardando(false)
    if (!err) {
      setModal({ abierto: false })
      cargarDatos()
    } else {
      setErrores({ general: 'Error al guardar. Verifica los datos e intenta de nuevo.' })
    }
  }

  const Field = ({ label, error, required, children }) => (
    <div>
      <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5">
        {label}{required && <span className="text-red-400 ml-0.5">*</span>}
      </label>
      {children}
      {error && <p className="text-red-500 text-xs mt-1 font-medium">{error}</p>}
    </div>
  )

  const inputClass = (campo) =>
    `w-full px-4 py-3 bg-slate-50 rounded-xl border outline-none transition-all focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 text-sm font-medium text-slate-800 ${
      errores[campo] ? 'border-red-300 bg-red-50' : 'border-slate-200'
    }`

  return (
    <Layout>
      <style jsx>{`
        .main-wrapper { padding: 2rem; max-width: 1400px; margin: 0 auto; }

        .filters-bar {
          display: flex;
          align-items: center;
          gap: 1rem;
          background: #f8fafc;
          padding: 0.75rem 1.25rem;
          border-radius: 1.25rem;
          border: 1px solid #e2e8f0;
          margin-bottom: 2.5rem;
        }

        .search-input-inner {
          flex: 1;
          background: transparent;
          border: none;
          outline: none;
          font-size: 0.95rem;
          color: #1e293b;
          padding-left: 0.5rem;
        }

        .alumnos-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
          gap: 2rem;
        }

        .student-card {
          background: white;
          border-radius: 2rem;
          padding: 2.5rem 1.5rem;
          border: 1px solid #f1f5f9;
          display: flex;
          flex-direction: column;
          align-items: center;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
          position: relative;
          box-shadow: 0 4px 6px -1px rgba(0,0,0,0.02);
        }

        .student-card:hover {
          transform: translateY(-5px);
          box-shadow: 0 20px 25px -5px rgba(0,0,0,0.05);
          border-color: #10b981;
        }

        .avatar {
          width: 5.5rem;
          height: 5.5rem;
          background: linear-gradient(135deg, #10b981 0%, #064e3b 100%);
          border-radius: 1.75rem;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-size: 1.75rem;
          font-weight: 800;
          margin-bottom: 1.5rem;
          box-shadow: 0 10px 15px -3px rgba(16,185,129,0.3);
        }

        .action-btn {
          padding: 0.6rem;
          border-radius: 0.75rem;
          transition: all 0.2s;
        }

        .modal-overlay {
          position: fixed;
          inset: 0;
          background: rgba(15,23,42,0.5);
          backdrop-filter: blur(4px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 999;
          padding: 1rem;
        }

        .modal-box {
          background: white;
          width: 100%;
          max-width: 640px;
          max-height: 90vh;
          border-radius: 2rem;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25);
        }

        .modal-header {
          padding: 1.75rem 2rem 1.25rem;
          border-bottom: 1px solid #f1f5f9;
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-shrink: 0;
        }

        .modal-body {
          padding: 1.5rem 2rem;
          overflow-y: auto;
          flex: 1;
        }

        .modal-footer {
          padding: 1.25rem 2rem;
          border-top: 1px solid #f1f5f9;
          display: flex;
          gap: 0.75rem;
          flex-shrink: 0;
          background: white;
        }

        .section-label {
          font-size: 0.65rem;
          font-weight: 800;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: #10b981;
          margin-bottom: 1rem;
          margin-top: 1.5rem;
          padding-bottom: 0.4rem;
          border-bottom: 2px solid #d1fae5;
        }

        .section-label:first-child { margin-top: 0; }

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

        .pagination-btn:hover { background: #f1f5f9; }
        .pagination-btn.active { background: #1B4332; color: white; border-color: #1B4332; }
        .pagination-btn:disabled { opacity: 0.4; cursor: not-allowed; }
      `}</style>

      <div className="main-wrapper">

        {/* ── HEADER: título + botón a la derecha ── */}
        <div className="flex flex-col md:flex-row justify-between items-end mb-8 gap-4">
          <div>
            <h1 className="text-4xl font-black text-slate-900 tracking-tight">Periodo Escolar</h1>
            <p className="text-slate-500 font-bold text-base mt-1">
              Periodo Escolar 2025–2026 • {filtrados.length} Estudiantes
            </p>
          </div>

          {/* BOTÓN MOVIDO AL EXTREMO DERECHO — junto al avatar del navbar */}
          <button
            onClick={abrirNuevo}
            className="bg-[#1B4332] hover:bg-[#2d6a4f] text-white px-8 py-3.5 rounded-2xl font-bold flex items-center gap-3 shadow-lg transition-all active:scale-95 ml-auto"
          >
            <PlusIcon /> Agregar Alumno
          </button>
        </div>

        {/* ── BARRA DE FILTROS ── */}
        <div className="filters-bar">
          <SearchIcon className="text-slate-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Buscar por nombre o matrícula..."
            className="search-input-inner"
            value={busqueda}
            onChange={(e) => { setBusqueda(e.target.value); setPagina(1) }}
          />
          <div className="h-6 w-[1px] bg-slate-300 mx-2" />
          <select
            className="bg-transparent font-bold text-slate-600 outline-none cursor-pointer pr-4"
            value={filtroGrupo}
            onChange={(e) => { setFiltroGrupo(e.target.value); setPagina(1) }}
          >
            <option value="">Todos los Grupos</option>
            {grupos.map(g => <option key={g.id_grupo} value={g.id_grupo}>{g.nombre_grupo}</option>)}
          </select>
        </div>

        {/* ── REJILLA ── */}
        {cargando ? (
          <div className="flex justify-center items-center py-24">
            <div className="w-10 h-10 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin" />
          </div>
        ) : filtrados.length === 0 ? (
          <div className="text-center py-24 text-slate-400">
            <p className="text-5xl mb-4">🎒</p>
            <p className="font-bold text-lg">No se encontraron alumnos</p>
            <p className="text-sm mt-1">Intenta con otra búsqueda o agrega un nuevo alumno</p>
          </div>
        ) : (
          <>
            <div className="alumnos-grid">
              {alumnosPagina.map(a => (
                <AlumnoCard
                  key={a.id_alumno}
                  alumno={a}
                  edad={calcularEdad(a.fecha_nacimiento)}
                  onEdit={() => abrirEditar(a)}
                  onDelete={async () => {
                    if (confirm(`¿Eliminar a ${a.nombre} ${a.apellido}? Esta acción no se puede deshacer.`)) {
                      await supabase.from('alumno').delete().eq('id_alumno', a.id_alumno)
                      cargarDatos()
                    }
                  }}
                />
              ))}
            </div>

            {/* PAGINACIÓN */}
            {totalPaginas > 1 && (
              <div className="flex justify-center items-center gap-2 mt-10">
                <button className="pagination-btn" disabled={pagina === 1} onClick={() => setPagina(p => p - 1)}>
                  ‹
                </button>
                {Array.from({ length: totalPaginas }, (_, i) => i + 1).map(n => (
                  <button key={n} className={`pagination-btn ${pagina === n ? 'active' : ''}`} onClick={() => setPagina(n)}>
                    {n}
                  </button>
                ))}
                <button className="pagination-btn" disabled={pagina === totalPaginas} onClick={() => setPagina(p => p + 1)}>
                  ›
                </button>
              </div>
            )}
          </>
        )}

        {/* ── MODAL COMPLETO ── */}
        {modal.abierto && (
          <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) setModal({ abierto: false }) }}>
            <div className="modal-box">

              {/* Header */}
              <div className="modal-header">
                <div>
                  <h2 className="text-xl font-black text-slate-800">
                    {modal.editando ? 'Editar Alumno' : 'Nuevo Registro'}
                  </h2>
                  <p className="text-xs text-slate-400 font-medium mt-0.5">
                    {modal.editando ? 'Modifica los datos del alumno' : 'Completa todos los campos obligatorios (*)'}
                  </p>
                </div>
                <button
                  onClick={() => setModal({ abierto: false })}
                  className="p-2 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-all"
                >
                  <CloseIcon />
                </button>
              </div>

              {/* Body con scroll */}
              <div className="modal-body">
                {errores.general && (
                  <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm font-medium">
                    {errores.general}
                  </div>
                )}

                <form onSubmit={guardar} id="form-alumno" noValidate>

                  {/* SECCIÓN: Datos personales */}
                  <p className="section-label">Datos Personales</p>
                  <div className="grid grid-cols-1 gap-4">

                    <Field label="Nombre(s)" error={errores.nombre} required>
                      <input
                        type="text"
                        placeholder="Ej. Gabriel Alejandro"
                        value={form.nombre}
                        onChange={e => setForm({ ...form, nombre: e.target.value })}
                        className={inputClass('nombre')}
                        maxLength={80}
                      />
                    </Field>

                    <div className="grid grid-cols-2 gap-4">
                      <Field label="Apellido Paterno" error={errores.apellido_paterno} required>
                        <input
                          type="text"
                          placeholder="Ej. Hernández"
                          value={form.apellido_paterno}
                          onChange={e => setForm({ ...form, apellido_paterno: e.target.value })}
                          className={inputClass('apellido_paterno')}
                          maxLength={50}
                        />
                      </Field>
                      <Field label="Apellido Materno" error={errores.apellido_materno}>
                        <input
                          type="text"
                          placeholder="Ej. López"
                          value={form.apellido_materno}
                          onChange={e => setForm({ ...form, apellido_materno: e.target.value })}
                          className={inputClass('apellido_materno')}
                          maxLength={50}
                        />
                      </Field>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <Field label="Género" error={errores.genero} required>
                        <select
                          value={form.genero}
                          onChange={e => setForm({ ...form, genero: e.target.value })}
                          className={inputClass('genero')}
                        >
                          <option value="">Seleccionar...</option>
                          <option value="M">Masculino</option>
                          <option value="F">Femenino</option>
                          <option value="NB">Prefiero no decir</option>
                        </select>
                      </Field>

                      <Field
                        label="Fecha de Nacimiento"
                        error={errores.fecha_nacimiento}
                        required
                      >
                        <input
                          type="date"
                          value={form.fecha_nacimiento}
                          min={`${MIN_YEAR}-01-01`}
                          max={`${MAX_YEAR}-12-31`}
                          onChange={e => setForm({ ...form, fecha_nacimiento: e.target.value })}
                          className={inputClass('fecha_nacimiento')}
                        />
                        {!errores.fecha_nacimiento && (
                          <p className="text-slate-400 text-xs mt-1">El alumno debe tener entre 11 y 15 años</p>
                        )}
                      </Field>
                    </div>

                    <Field label="CURP" error={errores.curp}>
                      <input
                        type="text"
                        placeholder="Ej. HEGA110315HOCRBL09"
                        value={form.curp}
                        onChange={e => setForm({ ...form, curp: e.target.value.toUpperCase() })}
                        className={inputClass('curp')}
                        maxLength={18}
                      />
                    </Field>

                    <Field label="Dirección" error={errores.direccion}>
                      <input
                        type="text"
                        placeholder="Calle, número, colonia"
                        value={form.direccion}
                        onChange={e => setForm({ ...form, direccion: e.target.value })}
                        className={inputClass('direccion')}
                        maxLength={150}
                      />
                    </Field>
                  </div>

                  {/* SECCIÓN: Datos escolares */}
                  <p className="section-label">Datos Escolares</p>
                  <div className="grid grid-cols-2 gap-4">

                    {!modal.editando && (
                      <Field label="Matrícula" error={errores.id_alumno} required>
                        <input
                          type="text"
                          placeholder="Ej. 211156"
                          value={form.id_alumno}
                          onChange={e => setForm({ ...form, id_alumno: e.target.value.replace(/\D/g, '') })}
                          className={inputClass('id_alumno')}
                          maxLength={10}
                        />
                      </Field>
                    )}

                    <Field label="Grupo" error={errores.id_grupo} required>
                      <select
                        value={form.id_grupo}
                        onChange={e => setForm({ ...form, id_grupo: e.target.value })}
                        className={inputClass('id_grupo')}
                      >
                        <option value="">Seleccionar grupo...</option>
                        {grupos.map(g => (
                          <option key={g.id_grupo} value={g.id_grupo}>{g.nombre_grupo}</option>
                        ))}
                      </select>
                    </Field>
                  </div>

                  {/* SECCIÓN: Datos del tutor */}
                  <p className="section-label">Datos del Tutor / Padre de Familia</p>
                  <div className="grid grid-cols-1 gap-4">

                    <Field label="Nombre del Tutor" error={errores.nombre_tutor}>
                      <input
                        type="text"
                        placeholder="Nombre completo del tutor"
                        value={form.nombre_tutor}
                        onChange={e => setForm({ ...form, nombre_tutor: e.target.value })}
                        className={inputClass('nombre_tutor')}
                        maxLength={100}
                      />
                    </Field>

                    <Field label="Teléfono del Tutor" error={errores.telefono_tutor}>
                      <input
                        type="tel"
                        placeholder="10 dígitos, ej. 9511234567"
                        value={form.telefono_tutor}
                        onChange={e => setForm({ ...form, telefono_tutor: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                        className={inputClass('telefono_tutor')}
                        maxLength={10}
                      />
                    </Field>
                  </div>

                </form>
              </div>

              {/* Footer */}
              <div className="modal-footer">
                <button
                  type="submit"
                  form="form-alumno"
                  disabled={guardando}
                  className="flex-1 bg-[#1B4332] hover:bg-[#2d6a4f] disabled:opacity-60 text-white py-3.5 rounded-2xl font-bold transition-all active:scale-95 flex items-center justify-center gap-2"
                >
                  {guardando ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                      Guardando...
                    </>
                  ) : (
                    <>{modal.editando ? 'Guardar Cambios' : 'Registrar Alumno'}</>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setModal({ abierto: false })}
                  className="px-8 bg-slate-100 hover:bg-slate-200 text-slate-600 py-3.5 rounded-2xl font-bold transition-all"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </Layout>
  )
}

// ── Tarjeta de alumno ─────────────────────────────────────────────
function AlumnoCard({ alumno, edad, onEdit, onDelete }) {
  return (
    <div className="student-card group">
      <div className="absolute top-4 right-4 flex gap-1 opacity-0 group-hover:opacity-100 transition-all transform translate-y-[-10px] group-hover:translate-y-0">
        <button onClick={onEdit} className="action-btn bg-emerald-50 text-emerald-600 hover:bg-emerald-600 hover:text-white"><EditIcon /></button>
        <button onClick={onDelete} className="action-btn bg-red-50 text-red-600 hover:bg-red-600 hover:text-white"><TrashIcon /></button>
      </div>

      <div className="avatar">
        {alumno.nombre?.charAt(0)}{alumno.apellido?.charAt(0)}
      </div>

      <div className="text-center">
        <h3 className="text-xl font-black text-slate-800 leading-tight uppercase">
          {alumno.nombre} <br />
          <span className="text-slate-400 font-bold text-sm">{alumno.apellido}</span>
        </h3>

        <div className="mt-6 space-y-2">
          <div className="inline-block bg-slate-100 px-4 py-1.5 rounded-lg text-[10px] font-black text-slate-500 tracking-widest">
            MATRÍCULA: {alumno.id_alumno}
          </div>
          <div className="block bg-emerald-50 px-4 py-1.5 rounded-lg text-[10px] font-black text-emerald-600 tracking-widest">
            {alumno.grupo?.nombre_grupo || 'GRUPO POR ASIGNAR'}
          </div>
        </div>

        <p className="mt-6 pt-4 border-t border-slate-50 text-[10px] font-bold text-slate-300 italic">
          {edad !== null ? `${edad} AÑOS CUMPLIDOS` : 'FECHA NO REGISTRADA'}
        </p>
      </div>
    </div>
  )
}

// ── Iconos ────────────────────────────────────────────────────────
const SearchIcon = ({ className }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24">
    <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
  </svg>
)
const PlusIcon = () => (
  <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24">
    <path d="M12 4v16m8-8H4" />
  </svg>
)
const EditIcon = () => (
  <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
    <path d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
  </svg>
)
const TrashIcon = () => (
  <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
    <path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
  </svg>
)
const CloseIcon = () => (
  <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
    <path d="M6 18L18 6M6 6l12 12" />
  </svg>
)