import { describe, expect, it } from 'vitest'
import { errorContrasena, requisitosContrasena } from '@/lib/contrasena'

describe('requisitosContrasena', () => {
  it('marca cada requisito por separado', () => {
    const faltan = requisitosContrasena('ayacucho2026x').filter((r) => !r.cumple).map((r) => r.texto)
    expect(faltan).toEqual(['Una letra mayúscula (A–Z)', 'Un símbolo, por ejemplo ! # $ % & * - _ .'])
  })

  it('acepta una contraseña con los cinco requisitos', () => {
    expect(requisitosContrasena('Ayacucho-2026!').every((r) => r.cumple)).toBe(true)
  })

  it('no cuenta la ñ ni las tildes como símbolo', () => {
    expect(requisitosContrasena('Añoranza2026x').find((r) => r.texto.startsWith('Un símbolo'))?.cumple).toBe(false)
  })
})

describe('errorContrasena', () => {
  it('dice qué falta y si no coinciden', () => {
    expect(errorContrasena('Corta1!', 'Corta1!')).toBe('Falta: al menos 12 caracteres.')
    expect(errorContrasena('ayacucho2026x', 'ayacucho2026x')).toBe('Falta: una letra mayúscula (A–Z).')
    expect(errorContrasena('Ayacucho-2026!', 'Ayacucho-2026?')).toBe('Las dos contraseñas no coinciden.')
    expect(errorContrasena('Ayacucho-2026!', 'Ayacucho-2026!')).toBeNull()
  })
})
