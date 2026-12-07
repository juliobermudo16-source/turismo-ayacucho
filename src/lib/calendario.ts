/**
 * Integración de eventos con calendarios: Google Calendar (enlace) y archivo .ics (RFC 5545).
 * Un evento es "de todo el día" si empieza a las 00:00 y termina a las 23:59 (hora de Lima):
 * así no se muestra una hora inventada cuando el programa aún no se conoce.
 */

export type EventoCalendario = {
  title: string
  slug: string
  description?: string | null
  venue?: string | null
  starts_at: string
  ends_at?: string | null
}

const ZONA = 'America/Lima'

/** Partes de fecha y hora en Lima (YYYY, MM, DD, HH, mm). */
function partesLima(iso: string) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', { timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date(iso))
      .map((x) => [x.type, x.value]),
  )
  return { y: p.year, m: p.month, d: p.day, h: p.hour, min: p.minute }
}

export function esTodoElDia(starts: string, ends?: string | null): boolean {
  const a = partesLima(starts)
  if (a.h !== '00' || a.min !== '00') return false
  if (!ends) return true
  const b = partesLima(ends)
  return b.h === '23' && b.min === '59'
}

/** Fecha legible: "9 dic 2026" o un rango; con hora solo si el evento la tiene. */
export function formatearFechaEvento(starts: string, ends?: string | null): string {
  if (esTodoElDia(starts, ends)) {
    const f = new Intl.DateTimeFormat('es-PE', { dateStyle: 'medium', timeZone: ZONA })
    const ini = f.format(new Date(starts))
    const fin = ends ? f.format(new Date(ends)) : ini
    return ini === fin ? `${ini} (todo el día)` : `${ini} — ${fin}`
  }
  const f = new Intl.DateTimeFormat('es-PE', { dateStyle: 'medium', timeStyle: 'short', timeZone: ZONA })
  return ends ? `${f.format(new Date(starts))} — ${f.format(new Date(ends))}` : f.format(new Date(starts))
}

const fechaUtc = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')

/** YYYYMMDD en Lima; para todo el día, el fin es exclusivo (día siguiente), como piden Google y RFC 5545. */
function rangoDias(e: EventoCalendario): [string, string] {
  const a = partesLima(e.starts_at)
  const b = partesLima(e.ends_at ?? e.starts_at)
  const fin = new Date(Date.UTC(Number(b.y), Number(b.m) - 1, Number(b.d) + 1))
  const finTxt = `${fin.getUTCFullYear()}${String(fin.getUTCMonth() + 1).padStart(2, '0')}${String(fin.getUTCDate()).padStart(2, '0')}`
  return [`${a.y}${a.m}${a.d}`, finTxt]
}

export function enlaceGoogleCalendar(e: EventoCalendario): string {
  const fechas = esTodoElDia(e.starts_at, e.ends_at)
    ? rangoDias(e).join('/')
    : `${fechaUtc(e.starts_at)}/${fechaUtc(e.ends_at ?? new Date(new Date(e.starts_at).getTime() + 2 * 3600_000).toISOString())}`
  const p = new URLSearchParams({ action: 'TEMPLATE', text: e.title, dates: fechas, details: e.description ?? '', location: e.venue ?? '' })
  return `https://calendar.google.com/calendar/render?${p.toString()}`
}

/** Escapa texto para un campo .ics (RFC 5545 §3.3.11). */
const escaparIcs = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')

/** Corta líneas largas a 75 octetos (aprox. caracteres) con continuación, como exige el estándar. */
function plegar(linea: string): string {
  const partes: string[] = []
  for (let i = 0; i < linea.length; i += 73) partes.push((i === 0 ? '' : ' ') + linea.slice(i, i + 73))
  return partes.join('\r\n')
}

export function generarIcs(e: EventoCalendario, sitio: string, ahora = new Date()): string {
  const todoElDia = esTodoElDia(e.starts_at, e.ends_at)
  const [ini, fin] = rangoDias(e)
  const lineas = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Turismo Ayacucho//juliosis.lat//ES',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${e.slug}@juliosis.lat`,
    `DTSTAMP:${fechaUtc(ahora.toISOString())}`,
    todoElDia ? `DTSTART;VALUE=DATE:${ini}` : `DTSTART:${fechaUtc(e.starts_at)}`,
    todoElDia ? `DTEND;VALUE=DATE:${fin}` : `DTEND:${fechaUtc(e.ends_at ?? new Date(new Date(e.starts_at).getTime() + 2 * 3600_000).toISOString())}`,
    `SUMMARY:${escaparIcs(e.title)}`,
    e.description ? `DESCRIPTION:${escaparIcs(e.description)}` : '',
    e.venue ? `LOCATION:${escaparIcs(e.venue)}` : '',
    `URL:${sitio}/eventos/${e.slug}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].filter(Boolean)
  return lineas.map(plegar).join('\r\n') + '\r\n'
}
