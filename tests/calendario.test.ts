import { describe, expect, it } from 'vitest'
import { enlaceGoogleCalendar, esTodoElDia, formatearFechaEvento, generarIcs } from '@/lib/calendario'

// 9 dic 2026, todo el día en Lima (UTC-5)
const todoElDia = {
  title: 'Escenificación de la Batalla de Ayacucho',
  slug: 'escenificacion-batalla-de-ayacucho-2026',
  description: 'Conmemoración anual; programa por confirmar.',
  venue: 'Santuario Histórico de la Pampa de Ayacucho, Quinua',
  starts_at: '2026-12-09T05:00:00Z',
  ends_at: '2026-12-10T04:59:00Z',
}

const conHora = { ...todoElDia, slug: 'feria', starts_at: '2026-12-20T15:00:00Z', ends_at: '2026-12-20T20:00:00Z' }

describe('esTodoElDia', () => {
  it('reconoce 00:00 a 23:59 en hora de Lima', () => {
    expect(esTodoElDia(todoElDia.starts_at, todoElDia.ends_at)).toBe(true)
    expect(esTodoElDia(conHora.starts_at, conHora.ends_at)).toBe(false)
  })
})

describe('formatearFechaEvento', () => {
  it('no muestra hora en eventos de todo el día', () => {
    const texto = formatearFechaEvento(todoElDia.starts_at, todoElDia.ends_at)
    expect(texto).toContain('(todo el día)')
    expect(texto).not.toMatch(/\d{1,2}:\d{2}/)
  })

  it('muestra la hora cuando el evento la tiene', () => {
    expect(formatearFechaEvento(conHora.starts_at, conHora.ends_at)).toMatch(/10:00/)
  })
})

describe('enlaceGoogleCalendar', () => {
  it('usa fechas de día completo con fin exclusivo', () => {
    const url = new URL(enlaceGoogleCalendar(todoElDia))
    expect(url.hostname).toBe('calendar.google.com')
    expect(url.searchParams.get('dates')).toBe('20261209/20261210')
    expect(url.searchParams.get('text')).toBe(todoElDia.title)
  })

  it('usa hora UTC cuando el evento tiene hora', () => {
    expect(new URL(enlaceGoogleCalendar(conHora)).searchParams.get('dates')).toBe('20261220T150000Z/20261220T200000Z')
  })
})

describe('generarIcs', () => {
  const ics = generarIcs(todoElDia, 'https://juliosis.lat', new Date('2026-12-06T12:00:00Z'))

  it('cumple la estructura RFC 5545 con saltos CRLF', () => {
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true)
    expect(ics.trimEnd().endsWith('END:VCALENDAR')).toBe(true)
    expect(ics).toContain('DTSTART;VALUE=DATE:20261209')
    expect(ics).toContain('DTEND;VALUE=DATE:20261210')
    expect(ics).toContain('UID:escenificacion-batalla-de-ayacucho-2026@juliosis.lat')
  })

  it('escapa comas y punto y coma del texto', () => {
    expect(ics).toContain('Pampa de Ayacucho\\, Quinua')
    expect(ics).toContain('Conmemoración anual\\; programa por confirmar.')
  })
})
