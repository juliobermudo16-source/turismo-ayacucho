import { describe, expect, it } from 'vitest'
import { canTransitionProvider, isValidRuc, slugify, transitionRequiresNotes } from '@/lib/domain'

describe('slugify', () => {
  it('genera URLs amigables sin tildes', () => {
    expect(slugify('Laguna de Paca')).toBe('laguna-de-paca')
    expect(slugify('  Complejo Arqueológico Wari! ')).toBe('complejo-arqueologico-wari')
    expect(slugify('Ñaña & Señor')).toBe('nana-senor')
  })
})

describe('máquina de estados de prestadores (RN-03)', () => {
  it('permite el flujo principal', () => {
    expect(canTransitionProvider('REGISTRADO', 'EN_EVALUACION')).toBe(true)
    expect(canTransitionProvider('EN_EVALUACION', 'APROBADO')).toBe(true)
    expect(canTransitionProvider('APROBADO', 'ACTIVO')).toBe(true)
    expect(canTransitionProvider('ACTIVO', 'SUSPENDIDO')).toBe(true)
  })
  it('permite el ciclo de observación y rehabilitación', () => {
    expect(canTransitionProvider('EN_EVALUACION', 'OBSERVADO')).toBe(true)
    expect(canTransitionProvider('OBSERVADO', 'EN_EVALUACION')).toBe(true)
    expect(canTransitionProvider('SUSPENDIDO', 'EN_EVALUACION')).toBe(true)
  })
  it('rechaza saltos no permitidos', () => {
    expect(canTransitionProvider('REGISTRADO', 'ACTIVO')).toBe(false)
    expect(canTransitionProvider('OBSERVADO', 'APROBADO')).toBe(false)
    expect(canTransitionProvider('SUSPENDIDO', 'ACTIVO')).toBe(false)
    expect(canTransitionProvider('INVENTADO', 'ACTIVO')).toBe(false)
  })
  it('exige motivo para observar y suspender', () => {
    expect(transitionRequiresNotes('OBSERVADO')).toBe(true)
    expect(transitionRequiresNotes('SUSPENDIDO')).toBe(true)
    expect(transitionRequiresNotes('APROBADO')).toBe(false)
  })
})

describe('validación de RUC', () => {
  it('acepta RUC con dígito verificador correcto', () => {
    expect(isValidRuc('20131312955')).toBe(true) // RUC público de SUNAT
  })
  it('rechaza formato o dígito verificador inválido', () => {
    expect(isValidRuc('20131312954')).toBe(false)
    expect(isValidRuc('30131312955')).toBe(false)
    expect(isValidRuc('2013131295')).toBe(false)
  })
})
