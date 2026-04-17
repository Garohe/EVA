import { createContext, useContext, useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(() => {
    const saved = localStorage.getItem('usuario')
    return saved ? JSON.parse(saved) : null
  })

  const login = (data) => {
    localStorage.setItem('usuario', JSON.stringify(data))
    setUsuario(data)
  }

  const logout = () => {
    localStorage.removeItem('usuario')
    setUsuario(null)
  }

  const rol = usuario?.rol?.nombre_rol || ''
  const esAdmin = rol === 'Administrador'
  const esDocente = rol === 'Docente'

  return (
    <AuthContext.Provider value={{ usuario, login, logout, rol, esAdmin, esDocente }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
