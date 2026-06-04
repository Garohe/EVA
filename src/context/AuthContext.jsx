import { createContext, useContext, useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(() => {
    const saved = localStorage.getItem('usuario')
    return saved ? JSON.parse(saved) : null
  })
  const [idsAlumnosVinculados, setIdsAlumnosVinculados] = useState(() => {
    const saved = localStorage.getItem('idsAlumnosVinculados')
    return saved ? JSON.parse(saved) : []
  })

  const rol = usuario?.rol?.nombre_rol || ''
  const esAdmin = rol === 'Administrador'
  const esDocente = rol === 'Docente'
  const esCoordinador = rol === 'Coordinador'
  const esSecretaria = rol === 'Secretaria'
  const esEstudiante = rol === 'Estudiante'
  const esPadre = rol === 'Padre/Tutor'

  // Para Estudiante: su id_usuario ES su id_alumno
  // Para Padre: buscar alumnos vinculados por id_tutor
  const idAlumnoPropio = esEstudiante ? usuario?.id_usuario : null

  const [gruposDocente, setGruposDocente] = useState(() => {
    const saved = localStorage.getItem('gruposDocente')
    return saved ? JSON.parse(saved) : []
  })

  useEffect(() => {
    if (esDocente && usuario?.id_usuario) {
      cargarGruposDocente(usuario.id_usuario)
    }
  }, [usuario, esDocente])

  useEffect(() => {
    if (esPadre && usuario?.id_usuario) {
      cargarHijosDePadre(usuario.id_usuario)
    }
  }, [usuario, esPadre])

  const cargarGruposDocente = async (idUsuario) => {
    const { data: docenteData } = await supabase
      .from('docente')
      .select('id_docente')
      .eq('id_usuario', idUsuario)
      .single()

    if (docenteData?.id_docente) {
      const { data: gruposData } = await supabase
        .from('grupo')
        .select('id_grupo, nombre_grupo')
        .eq('id_docente', docenteData.id_docente)

      const grupos = gruposData || []
      setGruposDocente(grupos)
      localStorage.setItem('gruposDocente', JSON.stringify(grupos))
    }
  }

  const cargarHijosDePadre = async (idUsuario) => {
    // Buscar el id_tutor del padre a partir de su id_usuario
    const { data: padreData } = await supabase
      .from('padre_tutor')
      .select('id_tutor')
      .eq('id_usuario', idUsuario)
      .single()

    if (padreData?.id_tutor) {
      // Buscar alumnos vinculados a este tutor
      const { data: alumnosData } = await supabase
        .from('alumno')
        .select('id_alumno')
        .eq('id_tutor', padreData.id_tutor)

      const ids = (alumnosData || []).map(a => a.id_alumno)
      setIdsAlumnosVinculados(ids)
      localStorage.setItem('idsAlumnosVinculados', JSON.stringify(ids))
    }
  }

  const login = (data) => {
    localStorage.setItem('usuario', JSON.stringify(data))
    setUsuario(data)
  }

  const logout = () => {
    localStorage.removeItem('usuario')
    localStorage.removeItem('idsAlumnosVinculados')
    localStorage.removeItem('gruposDocente')
    setUsuario(null)
    setIdsAlumnosVinculados([])
    setGruposDocente([])
  }

  return (
    <AuthContext.Provider value={{
      usuario, login, logout,
      rol, esAdmin, esDocente, esCoordinador, esSecretaria, esEstudiante, esPadre,
      idAlumnoPropio,
      idsAlumnosVinculados,
      gruposDocente,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
