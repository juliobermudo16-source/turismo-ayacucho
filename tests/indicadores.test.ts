import { describe, expect, it } from 'vitest'
import { porcentaje, rangoMeses, resumirVisitantes, type FilaVisitantes } from '@/lib/indicadores'

const fila = (recurso: string, anio: number, mes: number, nac: number, ext = 0, loc = 0, exo = 0): FilaVisitantes => ({
  recurso, anio, mes, nacionales: nac, extranjeros: ext, local_count: loc, exonerados: exo, total: nac + ext + loc + exo, fuente: `Hoja ${recurso}`,
})

describe('resumirVisitantes', () => {
  const filas = [
    fila('Santuario', 2026, 1, 100, 10, 5, 1),
    fila('Santuario', 2026, 2, 200, 20),
    fila('Occochaca', 2026, 2, 50, 1),
    fila('Santuario', 2025, 1, 80),
  ]

  it('suma por recurso y deja vacíos los meses sin registro', () => {
    const { recursos, totales, mesesConDatos } = resumirVisitantes(filas, 2026)
    const santuario = recursos.find((r) => r.nombre === 'Santuario')!
    expect(santuario.total).toBe(336)
    expect(santuario.meses.slice(0, 3)).toEqual([116, 220, null])
    expect(totales).toEqual({ nacionales: 350, extranjeros: 31, locales: 5, exonerados: 1, total: 387 })
    expect(mesesConDatos).toEqual([1, 2])
  })

  it('filtra por mes sin perder la serie mensual', () => {
    const { recursos, totales } = resumirVisitantes(filas, 2026, 2)
    expect(totales.total).toBe(271)
    expect(recursos.find((r) => r.nombre === 'Santuario')!.meses[0]).toBe(116)
  })

  it('solo compara con el año anterior si tiene los mismos meses', () => {
    // 2025 solo tiene enero: con ambos meses no hay comparación válida
    expect(resumirVisitantes(filas, 2026).recursos.find((r) => r.nombre === 'Santuario')!.variacion).toBeNull()
    // Solo enero: 116 frente a 80 → +45 %
    expect(resumirVisitantes(filas, 2026, 1).recursos.find((r) => r.nombre === 'Santuario')!.variacion).toBeCloseTo(45)
    expect(resumirVisitantes(filas, 2026, 2).recursos.find((r) => r.nombre === 'Occochaca')!.variacion).toBeNull()
  })
})

describe('rangoMeses y porcentaje', () => {
  it('describe los meses con registro', () => {
    expect(rangoMeses([1, 2, 3, 4, 5, 6, 7])).toBe('ene–jul')
    expect(rangoMeses([3])).toBe('mar')
    expect(rangoMeses([1, 3, 5])).toBe('ene, mar y may')
    expect(rangoMeses([])).toBe('')
  })
  it('redondea porcentajes y marca los muy pequeños', () => {
    expect(porcentaje(1526, 126837)).toBe('1')
    expect(porcentaje(669, 126837)).toBe('<1')
    expect(porcentaje(0, 10)).toBe('0')
    expect(porcentaje(5, 0)).toBe('0')
  })
})
