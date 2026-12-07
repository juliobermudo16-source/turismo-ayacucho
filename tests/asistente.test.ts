import { describe, expect, it } from 'vitest'
import { componerRespuesta, detectarIntencion, type Datos } from '@/lib/asistente'

const datos: Datos = {
  atractivos: [
    { name: 'Plaza Mayor de Huamanga', slug: 'plaza-mayor-de-huamanga', district: 'Ayacucho', summary: null, latitude: -13.1631, longitude: -74.2236 },
    { name: 'Complejo Arqueológico Wari', slug: 'complejo-arqueologico-wari', district: 'Quinua', summary: null, latitude: -13.0614, longitude: -74.194 },
    { name: 'Complejo Arqueológico de Vilcashuamán', slug: 'vilcashuaman', district: 'Vilcas Huamán', summary: null, latitude: -13.653, longitude: -73.9531 },
  ],
  prestadores: [
    { trade_name: 'Hotel Uno', slug: 'hotel-uno', type: 'HOTEL', district: 'AYACUCHO', description: 'Hotel (3 Estrellas) · 20 habitaciones' },
    { trade_name: 'Hostal Dos', slug: 'hostal-dos', type: 'HOSTAL', district: 'QUINUA', description: 'Hostal (1 Estrella)' },
  ],
  eventos: [{ title: 'Feria', slug: 'feria', starts_at: '2026-12-20T15:00:00Z', venue: 'Plaza Mayor' }],
}

describe('detectarIntencion', () => {
  it.each([
    ['¿Cómo llego a Wari?', 'como_llegar'],
    ['Hoteles en el centro', 'hospedaje'],
    ['¿Dónde puedo comer?', 'comida'],
    ['Próximos eventos', 'eventos'],
    ['¿Qué visitar en 1 día?', 'itinerario'],
    ['Hola', 'saludo'],
    ['Vilcashuamán', 'buscar'],
  ])('"%s" → %s', (pregunta, esperado) => {
    expect(detectarIntencion(pregunta)).toBe(esperado)
  })
})

describe('componerRespuesta', () => {
  it('da la ruta en Google Maps al atractivo pedido', () => {
    const r = componerRespuesta('¿Cómo llego a Wari?', datos)
    expect(r.tarjetas).toHaveLength(1)
    expect(r.tarjetas[0].titulo).toBe('Complejo Arqueológico Wari')
    expect(r.tarjetas[0].mapa).toBe('https://www.google.com/maps/dir/?api=1&destination=-13.0614,-74.194')
  })

  it('filtra hospedajes del centro y ordena por estrellas', () => {
    const r = componerRespuesta('Hoteles en el centro', datos)
    expect(r.tarjetas.map((t) => t.titulo)).toEqual(['Hotel Uno'])
  })

  it('no inventa restaurantes si no hay ninguno publicado', () => {
    const r = componerRespuesta('¿Dónde comer?', datos)
    expect(r.tarjetas).toEqual([])
    expect(r.texto).toMatch(/Aún no hay restaurantes/)
  })

  it('sugiere primero lo más cercano a la Plaza Mayor para un día', () => {
    const r = componerRespuesta('¿Qué visitar en 1 día?', datos)
    expect(r.tarjetas[0].titulo).toBe('Plaza Mayor de Huamanga')
    expect(r.enlace?.href).toBe('/planificador')
  })

  it('busca por nombre y admite que no sabe cuando no hay datos', () => {
    expect(componerRespuesta('Vilcashuamán', datos).tarjetas[0].href).toBe('/atractivos/vilcashuaman')
    expect(componerRespuesta('precio del dólar', datos).tarjetas).toEqual([])
  })

  it('lista eventos próximos', () => {
    const r = componerRespuesta('¿Qué eventos hay?', datos)
    expect(r.tarjetas[0].titulo).toBe('Feria')
  })
})
