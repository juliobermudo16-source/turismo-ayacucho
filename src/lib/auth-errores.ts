/**
 * Mensajes claros para los errores de Supabase Auth en el acceso y en el cambio de contraseña.
 * El acceso nunca revela si un correo está registrado: credenciales y cuenta sin confirmar
 * comparten el mismo mensaje.
 */

type ErrorAuth = { code?: string; status?: number; name?: string } | null | undefined

const DEMASIADOS_INTENTOS = 'Demasiados intentos seguidos. Espera unos minutos y vuelve a intentarlo.'

export function mensajeErrorAcceso(error: ErrorAuth): string {
  if (error?.status === 429 || error?.code === 'over_request_rate_limit') return DEMASIADOS_INTENTOS
  if (error?.code === 'invalid_credentials' || error?.code === 'email_not_confirmed') {
    return 'Correo o contraseña incorrectos. Si no recuerdas la contraseña, usa «¿Olvidaste tu contraseña?».'
  }
  return 'No se pudo iniciar sesión en este momento. Inténtalo de nuevo en unos minutos.'
}

export function mensajeErrorNuevaContrasena(error: ErrorAuth): string {
  switch (error?.code) {
    case 'same_password':
      return 'La nueva contraseña debe ser distinta de la anterior.'
    case 'weak_password':
      return 'La contraseña es débil o aparece en filtraciones conocidas. Elige otra.'
    case 'session_not_found':
    case 'session_expired':
    case 'reauthentication_needed':
      return 'El enlace ya venció. Pide uno nuevo en «¿Olvidaste tu contraseña?» y ábrelo en este mismo navegador.'
  }
  if (error?.name === 'AuthSessionMissingError') {
    return 'El enlace ya venció. Pide uno nuevo en «¿Olvidaste tu contraseña?» y ábrelo en este mismo navegador.'
  }
  if (error?.status === 429 || error?.code === 'over_request_rate_limit') return DEMASIADOS_INTENTOS
  return `No se pudo guardar la contraseña${error?.code ? ` (código: ${error.code})` : ''}. Pide un enlace nuevo.`
}
