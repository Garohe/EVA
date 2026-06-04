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
  estado_nacimiento: 'OC',
  homoclave: '',
  telefono_tutor: '',
  nombre_tutor: '',
  email_tutor: '',
  genero: '',
}

const CURRENT_YEAR = new Date().getFullYear()
const MIN_YEAR = CURRENT_YEAR - 15
const MAX_YEAR = CURRENT_YEAR - 11

// ── Estados de México para CURP ───────────────────────────────────
const ESTADOS_MEXICO = [
  { codigo: 'AS', nombre: 'Aguascalientes' },
  { codigo: 'BC', nombre: 'Baja California' },
  { codigo: 'BS', nombre: 'Baja California Sur' },
  { codigo: 'CC', nombre: 'Campeche' },
  { codigo: 'CL', nombre: 'Coahuila' },
  { codigo: 'CM', nombre: 'Colima' },
  { codigo: 'CS', nombre: 'Chiapas' },
  { codigo: 'CH', nombre: 'Chihuahua' },
  { codigo: 'DF', nombre: 'Ciudad de México' },
  { codigo: 'DG', nombre: 'Durango' },
  { codigo: 'GT', nombre: 'Guanajuato' },
  { codigo: 'GR', nombre: 'Guerrero' },
  { codigo: 'HG', nombre: 'Hidalgo' },
  { codigo: 'JC', nombre: 'Jalisco' },
  { codigo: 'MC', nombre: 'Estado de México' },
  { codigo: 'MN', nombre: 'Michoacán' },
  { codigo: 'MS', nombre: 'Morelos' },
  { codigo: 'NT', nombre: 'Nayarit' },
  { codigo: 'NL', nombre: 'Nuevo León' },
  { codigo: 'OC', nombre: 'Oaxaca' },
  { codigo: 'PL', nombre: 'Puebla' },
  { codigo: 'QT', nombre: 'Querétaro' },
  { codigo: 'QR', nombre: 'Quintana Roo' },
  { codigo: 'SP', nombre: 'San Luis Potosí' },
  { codigo: 'SL', nombre: 'Sinaloa' },
  { codigo: 'SR', nombre: 'Sonora' },
  { codigo: 'TC', nombre: 'Tabasco' },
  { codigo: 'TS', nombre: 'Tamaulipas' },
  { codigo: 'TL', nombre: 'Tlaxcala' },
  { codigo: 'VZ', nombre: 'Veracruz' },
  { codigo: 'YN', nombre: 'Yucatán' },
  { codigo: 'ZS', nombre: 'Zacatecas' },
  { codigo: 'NE', nombre: 'Nacido en el extranjero' },
]

// ── Generador de CURP (primeros 16 caracteres) ───────────────────
const VOCALES = 'AEIOU'
const CONSONANTES = 'BCDFGHJKLMNPQRSTVWXYZ'
const NOMBRES_COMPUESTOS = ['MARIA', 'MA', 'MA.', 'JOSE', 'J', 'J.']

const limpiar = (str) => (str || '').trim().toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

const primeraVocalInterna = (str) => {
  for (let i = 1; i < str.length; i++) if (VOCALES.includes(str[i])) return str[i]
  return 'X'
}

const primeraConsonanteInterna = (str) => {
  for (let i = 1; i < str.length; i++) if (CONSONANTES.includes(str[i])) return str[i]
  return 'X'
}

function generarCURP16(nombre, apellidoPaterno, apellidoMaterno, fechaNacimiento, genero, estadoCodigo) {
  if (!nombre || !apellidoPaterno || !fechaNacimiento || !genero || !estadoCodigo) return ''

  const nom = limpiar(nombre)
  const ap = limpiar(apellidoPaterno)
  const am = limpiar(apellidoMaterno)

  const partesNom = nom.split(/\s+/)
  let primerNom = partesNom[0]
  if (partesNom.length > 1 && NOMBRES_COMPUESTOS.includes(partesNom[0])) {
    primerNom = partesNom[1]
  }

  const c1 = ap[0] || 'X'
  const c2 = primeraVocalInterna(ap)
  const c3 = am ? am[0] : 'X'
  const c4 = primerNom[0] || 'X'

  const [year, month, day] = fechaNacimiento.split('-')
  const yy = year.slice(-2)

  // M(sistema)=Hombre→H(curp), F(sistema)=Mujer→M(curp)
  const generoCurp = genero === 'M' ? 'H' : genero === 'F' ? 'M' : ''
  if (!generoCurp) return ''

  const c14 = primeraConsonanteInterna(ap)
  const c15 = am ? primeraConsonanteInterna(am) : 'X'
  const c16 = primeraConsonanteInterna(primerNom)

  return `${c1}${c2}${c3}${c4}${yy}${month}${day}${generoCurp}${estadoCodigo}${c14}${c15}${c16}`
}

// ── Componentes FUERA del componente principal (evita pérdida de foco) ──
function Field({ label, error, required, children }) {
  return (
    <div>
      <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5">
        {label}{required && <span className="text-red-400 ml-0.5">*</span>}
      </label>
      {children}
      {error && <p className="text-red-500 text-xs mt-1 font-medium">{error}</p>}
    </div>
  )
}

function getInputClass(campo, errores) {
  return `w-full px-4 py-3 bg-slate-50 rounded-xl border outline-none transition-all focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 text-sm font-medium text-slate-800 ${
    errores[campo] ? 'border-red-300 bg-red-50' : 'border-slate-200'
  }`
}

// ── Componente principal ─────────────────────────────────────────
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

  // Auto-generar CURP cuando se llenan los campos requeridos
  useEffect(() => {
    if (!modal.abierto) return
    const curp16 = generarCURP16(
      form.nombre, form.apellido_paterno, form.apellido_materno,
      form.fecha_nacimiento, form.genero, form.estado_nacimiento
    )
    if (curp16) {
      const homo = (form.homoclave || '').toUpperCase().slice(0, 2)
      const nuevaCurp = homo.length === 2 ? curp16 + homo : ''
      setForm(prev => {
        if (prev.curp === nuevaCurp) return prev
        return { ...prev, curp: nuevaCurp }
      })
    }
  }, [form.nombre, form.apellido_paterno, form.apellido_materno, form.fecha_nacimiento, form.genero, form.estado_nacimiento, form.homoclave, modal.abierto])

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
    const curpExistente = a.curp || ''
    const homoExistente = curpExistente.length === 18 ? curpExistente.slice(-2) : ''
    setForm({
      ...FORM_VACIO,
      ...a,
      apellido_paterno: p[0] || '',
      apellido_materno: p.slice(1).join(' ') || '',
      id_grupo: a.id_grupo || '',
      estado_nacimiento: a.estado_nacimiento || 'OC',
      homoclave: homoExistente,
    })
    setErrores({})
    setModal({ abierto: true, editando: true })
  }

  const abrirNuevo = () => {
    setForm(FORM_VACIO)
    setErrores({})
    setModal({ abierto: true, editando: false })
  }

  // Helper para cambiar campos del form sin perder foco
  const cambio = (campo, valor) => setForm(prev => ({ ...prev, [campo]: valor }))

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
      const fechaNac = new Date(form.fecha_nacimiento + 'T12:00:00')
      if (isNaN(fechaNac.getTime())) {
        e.fecha_nacimiento = 'Fecha de nacimiento inválida.'
      } else if (fechaNac > new Date()) {
        e.fecha_nacimiento = 'La fecha de nacimiento no puede ser futura.'
      } else {
        const edad = calcularEdad(form.fecha_nacimiento)
        if (edad < 11 || edad > 15) e.fecha_nacimiento = 'El alumno debe tener entre 11 y 15 años.'
      }
    }

    if (!form.id_grupo) e.id_grupo = 'El grupo es obligatorio.'
    if (!form.genero) e.genero = 'El género es obligatorio.'

    if (!form.curp || form.curp.length !== 18)
      e.homoclave = 'Ingresa los 2 caracteres de homoclave para completar la CURP.'
    else if (!/^[A-Z]{4}\d{6}[HM][A-Z]{2}[A-Z]{3}[A-Z0-9]{2}$/.test(form.curp.toUpperCase()))
      e.curp = 'CURP inválida. Verifica el formato.'

    if (form.telefono_tutor && !/^\d{10}$/.test(form.telefono_tutor.replace(/\s/g, '')))
      e.telefono_tutor = 'El teléfono debe tener 10 dígitos.'

    if (form.email_tutor && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email_tutor))
      e.email_tutor = 'Correo electrónico inválido.'

    return e
  }

  const guardar = async (ev) => {
    ev.preventDefault()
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
      estado_nacimiento: form.estado_nacimiento || null,
      telefono_tutor: form.telefono_tutor?.trim() || null,
      nombre_tutor: form.nombre_tutor?.trim() || null,
      email_tutor: form.email_tutor?.trim() || null,
      genero: form.genero || null,
    }

    // Si hay datos de tutor, crear/vincular padre_tutor automáticamente
    let idTutorVinculado = null
    if (form.nombre_tutor?.trim() && form.telefono_tutor?.trim()) {
      // Buscar si ya existe un padre_tutor con ese teléfono
      const { data: tutorExistente } = await supabase
        .from('padre_tutor')
        .select('id_tutor')
        .eq('telefono', form.telefono_tutor.trim())
        .single()

      if (tutorExistente) {
        idTutorVinculado = tutorExistente.id_tutor
      } else {
        // Crear un usuario para el padre con rol Padre/Tutor
        const { data: rolPadre } = await supabase
          .from('rol')
          .select('id_rol')
          .eq('nombre_rol', 'Padre/Tutor')
          .single()

        if (rolPadre) {
          // Obtener siguiente ID de usuario (no es autoincrement)
          const { data: maxUsr } = await supabase.from('usuario').select('id_usuario').order('id_usuario', { ascending: false }).limit(1).single()
          const nextUsrId = (maxUsr?.id_usuario || 0) + 1

          const nombreParts = form.nombre_tutor.trim().split(' ')
          const { data: nuevoUsr } = await supabase
            .from('usuario')
            .insert([{
              id_usuario: nextUsrId,
              nombre: nombreParts[0] || form.nombre_tutor.trim(),
              apellido: nombreParts.slice(1).join(' ') || '',
              correo: form.email_tutor?.trim() || null,
              contrasena: 'padre123',
              id_rol: rolPadre.id_rol,
            }])
            .select('id_usuario')
            .single()

          if (nuevoUsr) {
            // Obtener siguiente ID de padre_tutor
            const { data: maxTutor } = await supabase.from('padre_tutor').select('id_tutor').order('id_tutor', { ascending: false }).limit(1).single()
            const nextTutorId = (maxTutor?.id_tutor || 0) + 1

            const { data: nuevoTutor } = await supabase
              .from('padre_tutor')
              .insert([{
                id_tutor: nextTutorId,
                id_usuario: nuevoUsr.id_usuario,
                telefono: form.telefono_tutor.trim(),
              }])
              .select('id_tutor')
              .single()

            if (nuevoTutor) idTutorVinculado = nuevoTutor.id_tutor
          }
        }
      }
    }

    if (idTutorVinculado) payload.id_tutor = idTutorVinculado

    const { error: err } = modal.editando
      ? await supabase.from('alumno').update(payload).eq('id_alumno', form.id_alumno)
      : await supabase.from('alumno').insert([{ ...payload, id_alumno: Number(form.id_alumno) }])

    setGuardando(false)
    if (!err) {
      setModal({ abierto: false })
      cargarDatos()
    } else {
      console.error('Error Supabase:', err)
      const detalle = err.message || err.details || 'Error desconocido'
      setErrores({ general: `Error al guardar: ${detalle}` })
    }
  }

  // Vista previa de los 16 primeros caracteres
  const curpPreview = generarCURP16(
    form.nombre, form.apellido_paterno, form.apellido_materno,
    form.fecha_nacimiento, form.genero, form.estado_nacimiento
  )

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

        {/* ── HEADER ── */}
        <div className="flex flex-col md:flex-row justify-between items-end mb-8 gap-4">
          <div>
            <h1 className="text-4xl font-black text-slate-900 tracking-tight">Periodo Escolar</h1>
            <p className="text-slate-500 font-bold text-base mt-1">
              Periodo Escolar 2025–2026 • {filtrados.length} Estudiantes
            </p>
          </div>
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

            {totalPaginas > 1 && (
              <div className="flex justify-center items-center gap-1.5 mt-10 flex-wrap">
                <button className="pagination-btn" disabled={pagina === 1} onClick={() => setPagina(1)}>«</button>
                <button className="pagination-btn" disabled={pagina === 1} onClick={() => setPagina(p => p - 1)}>‹</button>
                {(() => {
                  const pages = []
                  const delta = 2
                  const left = Math.max(2, pagina - delta)
                  const right = Math.min(totalPaginas - 1, pagina + delta)
                  pages.push(1)
                  if (left > 2) pages.push('...')
                  for (let i = left; i <= right; i++) pages.push(i)
                  if (right < totalPaginas - 1) pages.push('...')
                  if (totalPaginas > 1) pages.push(totalPaginas)
                  return pages.map((n, idx) =>
                    n === '...'
                      ? <span key={`dots-${idx}`} className="px-2 text-slate-400 select-none">...</span>
                      : <button key={n} className={`pagination-btn ${pagina === n ? 'active' : ''}`} onClick={() => setPagina(n)}>{n}</button>
                  )
                })()}
                <button className="pagination-btn" disabled={pagina === totalPaginas} onClick={() => setPagina(p => p + 1)}>›</button>
                <button className="pagination-btn" disabled={pagina === totalPaginas} onClick={() => setPagina(totalPaginas)}>»</button>
                <span className="ml-3 text-sm text-slate-500">Página {pagina} de {totalPaginas}</span>
              </div>
            )}
          </>
        )}

        {/* ── MODAL COMPLETO ── */}
        {modal.abierto && (
          <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) setModal({ abierto: false }) }}>
            <div className="modal-box">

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
                        onChange={e => cambio('nombre', e.target.value)}
                        className={getInputClass('nombre', errores)}
                        maxLength={80}
                      />
                    </Field>

                    <div className="grid grid-cols-2 gap-4">
                      <Field label="Apellido Paterno" error={errores.apellido_paterno} required>
                        <input
                          type="text"
                          placeholder="Ej. Hernández"
                          value={form.apellido_paterno}
                          onChange={e => cambio('apellido_paterno', e.target.value)}
                          className={getInputClass('apellido_paterno', errores)}
                          maxLength={50}
                        />
                      </Field>
                      <Field label="Apellido Materno" error={errores.apellido_materno}>
                        <input
                          type="text"
                          placeholder="Ej. López"
                          value={form.apellido_materno}
                          onChange={e => cambio('apellido_materno', e.target.value)}
                          className={getInputClass('apellido_materno', errores)}
                          maxLength={50}
                        />
                      </Field>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <Field label="Género" error={errores.genero} required>
                        <select
                          value={form.genero}
                          onChange={e => cambio('genero', e.target.value)}
                          className={getInputClass('genero', errores)}
                        >
                          <option value="">Seleccionar...</option>
                          <option value="M">Hombre</option>
                          <option value="F">Mujer</option>
                        </select>
                      </Field>

                      <Field label="Fecha de Nacimiento" error={errores.fecha_nacimiento} required>
                        <input
                          type="date"
                          value={form.fecha_nacimiento}
                          min={`${MIN_YEAR}-01-01`}
                          max={`${MAX_YEAR}-12-31`}
                          onChange={e => cambio('fecha_nacimiento', e.target.value)}
                          className={getInputClass('fecha_nacimiento', errores)}
                        />
                        {!errores.fecha_nacimiento && (
                          <p className="text-slate-400 text-xs mt-1">El alumno debe tener entre 11 y 15 años</p>
                        )}
                      </Field>
                    </div>

                    <Field label="Estado de Nacimiento" error={errores.estado_nacimiento} required>
                      <select
                        value={form.estado_nacimiento}
                        onChange={e => cambio('estado_nacimiento', e.target.value)}
                        className={getInputClass('estado_nacimiento', errores)}
                      >
                        <option value="">Seleccionar estado...</option>
                        {ESTADOS_MEXICO.map(est => (
                          <option key={est.codigo} value={est.codigo}>
                            {est.nombre} ({est.codigo})
                          </option>
                        ))}
                      </select>
                    </Field>

                    {/* CURP */}
                    <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-3">
                        CURP (se genera automáticamente)
                      </label>

                      {curpPreview && (
                        <div className="mb-3 p-2.5 bg-blue-50 border border-blue-200 rounded-lg">
                          <p className="text-[10px] font-bold text-blue-400 uppercase tracking-widest mb-1">Primeros 16 caracteres (automático)</p>
                          <p className="text-base font-black text-blue-700 tracking-wider font-mono">
                            {curpPreview}<span className="text-blue-300">{form.homoclave || '??'}</span>
                          </p>
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-3 items-end">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">
                            Homoclave (2 dígitos del registro civil)
                          </label>
                          <input
                            type="text"
                            placeholder="Ej. 09"
                            value={form.homoclave}
                            onChange={e => cambio('homoclave', e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 2))}
                            className={`w-full px-3 py-2.5 bg-white rounded-lg border outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 text-sm font-black text-slate-800 text-center tracking-widest font-mono ${errores.homoclave ? 'border-red-300 bg-red-50' : 'border-slate-200'}`}
                            maxLength={2}
                          />
                          {errores.homoclave && <p className="text-red-500 text-xs mt-1 font-medium">{errores.homoclave}</p>}
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">
                            CURP completa (18 caracteres)
                          </label>
                          <input
                            type="text"
                            placeholder="Se llena automáticamente"
                            value={form.curp}
                            readOnly
                            className={`w-full px-3 py-2.5 bg-slate-100 rounded-lg border outline-none text-xs font-black text-slate-800 tracking-wider font-mono cursor-not-allowed ${errores.curp ? 'border-red-300 bg-red-50' : 'border-slate-200'}`}
                          />
                        </div>
                      </div>
                      {errores.curp && <p className="text-red-500 text-xs mt-2 font-medium">{errores.curp}</p>}
                      {form.curp && form.curp.length === 18 && !errores.curp && (
                        <p className="text-emerald-500 text-xs mt-2 font-medium">CURP completa: {form.curp}</p>
                      )}
                    </div>

                    <Field label="Dirección" error={errores.direccion}>
                      <input
                        type="text"
                        placeholder="Calle, número, colonia"
                        value={form.direccion}
                        onChange={e => cambio('direccion', e.target.value)}
                        className={getInputClass('direccion', errores)}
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
                          onChange={e => cambio('id_alumno', e.target.value.replace(/\D/g, ''))}
                          className={getInputClass('id_alumno', errores)}
                          maxLength={10}
                        />
                      </Field>
                    )}
                    <Field label="Grupo" error={errores.id_grupo} required>
                      <select
                        value={form.id_grupo}
                        onChange={e => cambio('id_grupo', e.target.value)}
                        className={getInputClass('id_grupo', errores)}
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
                        onChange={e => cambio('nombre_tutor', e.target.value)}
                        className={getInputClass('nombre_tutor', errores)}
                        maxLength={100}
                      />
                    </Field>

                    <Field label="Teléfono del Tutor" error={errores.telefono_tutor}>
                      <input
                        type="tel"
                        placeholder="10 dígitos, ej. 9511234567"
                        value={form.telefono_tutor}
                        onChange={e => cambio('telefono_tutor', e.target.value.replace(/\D/g, '').slice(0, 10))}
                        className={getInputClass('telefono_tutor', errores)}
                        maxLength={10}
                      />
                    </Field>

                    <Field label="Correo del Tutor" error={errores.email_tutor}>
                      <input
                        type="email"
                        placeholder="correo@ejemplo.com"
                        value={form.email_tutor}
                        onChange={e => cambio('email_tutor', e.target.value)}
                        className={getInputClass('email_tutor', errores)}
                        maxLength={100}
                      />
                    </Field>
                  </div>

                </form>
              </div>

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
        <h3 className="text-2xl font-black text-slate-800 leading-tight uppercase">
          {alumno.nombre} <br />
          <span className="text-slate-400 font-bold text-base">{alumno.apellido}</span>
        </h3>

        <div className="mt-6 space-y-2">
          <div className="inline-block bg-slate-100 px-4 py-2 rounded-lg text-xs font-black text-slate-500 tracking-widest">
            MATRÍCULA: {alumno.id_alumno}
          </div>
          <div className="block bg-emerald-50 px-4 py-2 rounded-lg text-xs font-black text-emerald-600 tracking-widest">
            {alumno.grupo?.nombre_grupo || 'GRUPO POR ASIGNAR'}
          </div>
          {alumno.curp && (
            <div className="block bg-blue-50 px-4 py-2 rounded-lg text-[11px] font-black text-blue-600 tracking-widest">
              CURP: {alumno.curp}
            </div>
          )}
          {alumno.genero && (
            <div className="block bg-purple-50 px-4 py-2 rounded-lg text-xs font-bold text-purple-600 tracking-wide">
              {alumno.genero === 'M' ? 'Hombre' : alumno.genero === 'F' ? 'Mujer' : alumno.genero}
            </div>
          )}
        </div>

        <p className="mt-6 pt-4 border-t border-slate-50 text-xs font-bold text-slate-400 italic">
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
