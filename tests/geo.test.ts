import { describe, expect, it } from 'vitest'
import { distanceMeters, estimateTravelMinutes, formatDistance, orderByNearest } from '@/lib/geo'

const plaza = { lat: -13.1631, lng: -74.2236 }
const wari = { lat: -13.0602, lng: -74.1977 }

describe('geo', () => {
  it('calcula distancias con Haversine (Plaza Mayor → Wari ≈ 11.7 km)', () => {
    const d = distanceMeters(plaza, wari)
    expect(d).toBeGreaterThan(11000)
    expect(d).toBeLessThan(12500)
    expect(distanceMeters(plaza, plaza)).toBe(0)
  })

  it('ordena paradas por vecino más cercano desde la primera', () => {
    const a = { id: 'a', ...plaza }
    const far = { id: 'far', ...wari }
    const near = { id: 'near', lat: -13.1640, lng: -74.2240 }
    expect(orderByNearest([a, far, near]).map((p) => p.id)).toEqual(['a', 'near', 'far'])
  })

  it('estima modo y tiempo de traslado', () => {
    expect(estimateTravelMinutes(500).mode).toBe('a pie')
    expect(estimateTravelMinutes(10000)).toEqual({ minutes: 28, mode: 'vehículo' })
  })

  it('formatea distancias', () => {
    expect(formatDistance(850)).toBe('850 m')
    expect(formatDistance(11734)).toBe('11.7 km')
  })
})
