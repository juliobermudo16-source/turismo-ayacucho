import { describe, expect, it } from 'vitest'
import { construirMes, leerMes, mesVecino, rangoMes } from '@/lib/calendario-mes'
import { formatearTiempo, recomendacionesPorAltitud, filtraDistancia } from '@/lib/viaje'

const navidad = { slug: 'navidad', title: 'Navidad', category: 'FESTIVIDAD', starts_at: '2026-12-25T05:00:00Z', ends_at: '2026-12-26T04:59:00Z' }
const carnaval = { slug: 'carnaval', title: 'Carnaval', category: 'FESTIVAL', starts_at: '2027-02-06T05:00:00Z', ends_at: '2027-02-10T04:59:00Z' }

describe('construirMes', () => {
  it('arma semanas de lunes a domingo (diciembre de 2026 empieza en martes)', () => {
    const semanas = construirMes(2026, 12, [])
    expect(semanas[0][0]).toMatchObject({ fecha: '2026-11-30', delMes: false })
    expect(semanas[0][1]).toMatchObject({ fecha: '2026-12-01', delMes: true })
    expect(semanas.every((s) => s.length === 7)).toBe(true)
    expect(semanas.at(-1)!.some((d) => d.fecha === '2026-12-31')).toBe(true)
  })

  it('coloca el evento en su día en hora de Lima', () => {
    const dias = construirMes(2026, 12, [navidad]).flat()
    expect(dias.find((d) => d.fecha === '2026-12-25')!.eventos).toHaveLength(1)
    expect(dias.find((d) => d.fecha === '2026-12-26')!.eventos).toHaveLength(0)
  })

  it('repite un evento de varios días en cada día', () => {
    const dias = construirMes(2027, 2, [carnaval]).flat().filter((d) => d.eventos.length)
    expect(dias.map((d) => d.fecha)).toEqual(['2027-02-06', '2027-02-07', '2027-02-08', '2027-02-09'])
  })
})

describe('meses', () => {
  it('lee YYYY-MM y pasa de diciembre a enero', () => {
    expect(leerMes('2027-03')).toEqual({ anio: 2027, mes: 3 })
    expect(leerMes('2027-13', new Date('2026-12-07T15:00:00Z'))).toEqual({ anio: 2026, mes: 12 })
    expect(mesVecino(2026, 12, 1)).toEqual({ anio: 2027, mes: 1 })
    expect(mesVecino(2027, 1, -1)).toEqual({ anio: 2026, mes: 12 })
  })

  it('el rango del mes empieza a medianoche de Lima', () => {
    expect(rangoMes(2026, 12).desde.toISOString()).toBe('2026-12-01T05:00:00.000Z')
    expect(rangoMes(2026, 12).hasta.toISOString()).toBe('2027-01-01T05:00:00.000Z')
  })
})

describe('viaje', () => {
  it('formatea tiempos de viaje', () => {
    expect(formatearTiempo(0)).toBe('En la ciudad')
    expect(formatearTiempo(35)).toBe('35 min')
    expect(formatearTiempo(113)).toBe('1 h 53 min')
    expect(formatearTiempo(120)).toBe('2 h')
  })

  it('da recomendaciones por piso altitudinal', () => {
    expect(recomendacionesPorAltitud(2748)?.zona).toBe('Valle interandino templado')
    expect(recomendacionesPorAltitud(3477)?.zona).toBe('Quechua alta y suni')
    expect(recomendacionesPorAltitud(3982)?.consejos[0]).toMatch(/soroche/)
    expect(recomendacionesPorAltitud(null)).toBeNull()
  })

  it('filtra por distancia desde Huamanga', () => {
    expect(filtraDistancia(2, 'ciudad')).toBe(true)
    expect(filtraDistancia(125, 'dia')).toBe(true)
    expect(filtraDistancia(373, 'lejos')).toBe(true)
    expect(filtraDistancia(373, 'dia')).toBe(false)
  })
})
