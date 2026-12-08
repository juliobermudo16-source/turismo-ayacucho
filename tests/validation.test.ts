import { describe, expect, it } from 'vitest'
import { toCsv } from '@/lib/csv'
import { attractionSchema, eventSchema, providerSchema } from '@/lib/validation'

const validAttraction = { name: 'Plaza Mayor', slug: 'plaza-mayor', category_id: '1', latitude: '-13.16', longitude: '-74.22', status: 'BORRADOR' }

describe('attractionSchema', () => {
  it('acepta datos válidos y convierte coordenadas a número', () => {
    const r = attractionSchema.parse({ ...validAttraction, summary: '' })
    expect(r.latitude).toBe(-13.16)
    expect(r.summary).toBeNull()
  })
  it('rechaza slug inválido, coordenadas fuera de rango y estado desconocido', () => {
    expect(attractionSchema.safeParse({ ...validAttraction, slug: 'Plaza Mayor' }).success).toBe(false)
    expect(attractionSchema.safeParse({ ...validAttraction, latitude: '-200' }).success).toBe(false)
    expect(attractionSchema.safeParse({ ...validAttraction, status: 'HACKEADO' }).success).toBe(false)
  })
  it('solo acepta video https', () => {
    expect(attractionSchema.safeParse({ ...validAttraction, video_url: 'javascript:alert(1)' }).success).toBe(false)
    expect(attractionSchema.safeParse({ ...validAttraction, video_url: 'https://youtu.be/abcdefghijk' }).success).toBe(true)
  })
  it('valida provincia, altitud y distancias de acceso', () => {
    const r = attractionSchema.parse({ ...validAttraction, province: 'Vilcas Huamán', altitude_m: '3490', road_km: '118.5', road_minutes: '' })
    expect(r.province).toBe('Vilcas Huamán')
    expect(r.altitude_m).toBe(3490)
    expect(r.road_km).toBe(118.5)
    expect(r.road_minutes).toBeNull()
    expect(attractionSchema.safeParse({ ...validAttraction, province: 'Cusco' }).success).toBe(false)
    expect(attractionSchema.safeParse({ ...validAttraction, altitude_m: '9000' }).success).toBe(false)
    expect(attractionSchema.safeParse({ ...validAttraction, altitude_m: '2761.5' }).success).toBe(false)
    expect(attractionSchema.safeParse({ ...validAttraction, road_minutes: '-5' }).success).toBe(false)
  })
  it('la casilla de destacado es verdadera solo si se marca', () => {
    expect(attractionSchema.parse(validAttraction).featured).toBe(false)
    expect(attractionSchema.parse({ ...validAttraction, featured: 'on' }).featured).toBe(true)
  })
})

describe('providerSchema', () => {
  const base = { type: 'HOTEL', trade_name: 'Hotel X', slug: 'hotel-x' }
  it('valida RUC con dígito verificador', () => {
    expect(providerSchema.safeParse({ ...base, ruc: '20131312955' }).success).toBe(true)
    expect(providerSchema.safeParse({ ...base, ruc: '20131312954' }).success).toBe(false)
  })
  it('exige latitud y longitud juntas', () => {
    expect(providerSchema.safeParse({ ...base, latitude: '-13.1', longitude: '' }).success).toBe(false)
    expect(providerSchema.safeParse({ ...base, latitude: '-13.1', longitude: '-74.2' }).success).toBe(true)
  })
})

describe('eventSchema', () => {
  it('rechaza fin anterior al inicio', () => {
    const r = eventSchema.safeParse({ title: 'Feria', slug: 'feria', category: 'FERIA', status: 'BORRADOR', starts_at: '2026-11-14T10:00', ends_at: '2026-11-13T10:00' })
    expect(r.success).toBe(false)
  })
})

describe('toCsv', () => {
  it('escapa comillas, comas y neutraliza fórmulas', () => {
    const csv = toCsv([{ a: 'x,"y"', b: '=SUM(A1)' }])
    expect(csv).toContain('"x,""y"""')
    expect(csv).toContain("'=SUM(A1)")
    expect(csv.startsWith('﻿')).toBe(true)
  })
})
