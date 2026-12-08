import { describe, expect, it } from 'vitest'
import { mensajeErrorAcceso, mensajeErrorNuevaContrasena } from '@/lib/auth-errores'

describe('mensajeErrorAcceso', () => {
  it('no revela si la cuenta existe o está sin confirmar', () => {
    expect(mensajeErrorAcceso({ code: 'invalid_credentials', status: 400 })).toBe(mensajeErrorAcceso({ code: 'email_not_confirmed', status: 400 }))
    expect(mensajeErrorAcceso({ code: 'invalid_credentials' })).toMatch(/Olvidaste tu contraseña/)
  })

  it('avisa cuando Supabase limita los intentos', () => {
    expect(mensajeErrorAcceso({ status: 429 })).toMatch(/Demasiados intentos/)
    expect(mensajeErrorAcceso({ code: 'over_request_rate_limit' })).toMatch(/Demasiados intentos/)
  })
})

describe('mensajeErrorNuevaContrasena', () => {
  it('explica el motivo del rechazo', () => {
    expect(mensajeErrorNuevaContrasena({ code: 'same_password' })).toMatch(/distinta de la anterior/)
    expect(mensajeErrorNuevaContrasena({ code: 'weak_password' })).toMatch(/débil/)
    expect(mensajeErrorNuevaContrasena({ code: 'session_not_found' })).toMatch(/mismo navegador/)
    expect(mensajeErrorNuevaContrasena({ name: 'AuthSessionMissingError' })).toMatch(/venció/)
  })

  it('muestra el código cuando el error es desconocido', () => {
    expect(mensajeErrorNuevaContrasena({ code: 'unexpected_failure' })).toBe('No se pudo guardar la contraseña (código: unexpected_failure). Pide un enlace nuevo.')
    expect(mensajeErrorNuevaContrasena(null)).toBe('No se pudo guardar la contraseña. Pide un enlace nuevo.')
  })
})
