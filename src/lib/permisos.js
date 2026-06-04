// Roles del sistema
export const ROLES = {
  ADMIN: 'Administrador',
  DOCENTE: 'Docente',
  COORDINADOR: 'Coordinador',
  SECRETARIA: 'Secretaria',
  ESTUDIANTE: 'Estudiante',
  PADRE: 'Padre/Tutor',
}

// Roles permitidos por módulo
export const PERMISOS_MODULO = {
  dashboard:      [ROLES.ADMIN, ROLES.COORDINADOR, ROLES.SECRETARIA, ROLES.ESTUDIANTE],
  alumnos:        [ROLES.ADMIN, ROLES.COORDINADOR, ROLES.SECRETARIA, ROLES.ESTUDIANTE],
  calificaciones: [ROLES.ADMIN, ROLES.DOCENTE, ROLES.COORDINADOR, ROLES.SECRETARIA, ROLES.ESTUDIANTE, ROLES.PADRE],
  asistencia:     [ROLES.ADMIN, ROLES.DOCENTE, ROLES.COORDINADOR, ROLES.PADRE],
  ia:             [ROLES.ADMIN, ROLES.DOCENTE, ROLES.COORDINADOR, ROLES.PADRE],
  reportes:       [ROLES.ADMIN, ROLES.COORDINADOR, ROLES.SECRETARIA],
  usuarios:       [ROLES.ADMIN],
}

// Roles que pueden editar/capturar en cada módulo
export const PERMISOS_EDICION = {
  calificaciones: [ROLES.ADMIN, ROLES.DOCENTE, ROLES.COORDINADOR],
  asistencia:     [ROLES.ADMIN, ROLES.DOCENTE, ROLES.COORDINADOR],
  alumnos:        [ROLES.ADMIN, ROLES.DOCENTE, ROLES.COORDINADOR, ROLES.SECRETARIA],
  usuarios:       [ROLES.ADMIN],
}

/**
 * Verifica si un rol tiene acceso a un módulo
 */
export function tieneAcceso(rol, modulo) {
  const permitidos = PERMISOS_MODULO[modulo]
  if (!permitidos) return false
  return permitidos.includes(rol)
}

/**
 * Verifica si un rol puede editar/capturar en un módulo
 */
export function puedeEditar(rol, modulo) {
  const permitidos = PERMISOS_EDICION[modulo]
  if (!permitidos) return false
  return permitidos.includes(rol)
}
