/** Cuadrícula mensual del calendario de eventos (semanas de lunes a domingo, hora de Lima). */

export type EventoMes = { slug: string; title: string; category: string; starts_at: string; ends_at: string | null }
export type DiaMes = { fecha: string; dia: number; delMes: boolean; eventos: EventoMes[] }

const ZONA = 'America/Lima'
export const NOMBRES_MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre']
export const DIAS_SEMANA = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']

/** Fecha YYYY-MM-DD de un instante, en hora de Lima. */
export function fechaLima(iso: string | Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso))
}

const sumarDias = (fecha: string, n: number) => {
  const d = new Date(`${fecha}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

/** Interpreta "YYYY-MM"; si no es válido, usa el mes actual en Lima. */
export function leerMes(valor: string | undefined, hoy = new Date()): { anio: number; mes: number } {
  const m = valor?.match(/^(\d{4})-(\d{2})$/)
  if (m && Number(m[2]) >= 1 && Number(m[2]) <= 12) return { anio: Number(m[1]), mes: Number(m[2]) }
  const [a, mm] = fechaLima(hoy).split('-').map(Number)
  return { anio: a, mes: mm }
}

export function claveMes(anio: number, mes: number): string {
  return `${anio}-${String(mes).padStart(2, '0')}`
}

export function mesVecino(anio: number, mes: number, delta: number): { anio: number; mes: number } {
  const total = anio * 12 + (mes - 1) + delta
  return { anio: Math.floor(total / 12), mes: (total % 12) + 1 }
}

/** Primer y último instante del mes (para consultar la base). */
export function rangoMes(anio: number, mes: number): { desde: Date; hasta: Date } {
  const sig = mesVecino(anio, mes, 1)
  return { desde: new Date(`${claveMes(anio, mes)}-01T00:00:00-05:00`), hasta: new Date(`${claveMes(sig.anio, sig.mes)}-01T00:00:00-05:00`) }
}

export function construirMes(anio: number, mes: number, eventos: EventoMes[]): DiaMes[][] {
  const primero = `${claveMes(anio, mes)}-01`
  const diaSemana = (new Date(`${primero}T12:00:00Z`).getUTCDay() + 6) % 7 // 0 = lunes
  let fecha = sumarDias(primero, -diaSemana)
  const semanas: DiaMes[][] = []
  do {
    const semana: DiaMes[] = []
    for (let i = 0; i < 7; i++) {
      const delDia = eventos.filter((e) => {
        const ini = fechaLima(e.starts_at)
        const fin = fechaLima(e.ends_at ?? e.starts_at)
        return ini <= fecha && fecha <= fin
      })
      semana.push({ fecha, dia: Number(fecha.slice(8)), delMes: fecha.slice(0, 7) === claveMes(anio, mes), eventos: delDia })
      fecha = sumarDias(fecha, 1)
    }
    semanas.push(semana)
  } while (fecha.slice(0, 7) === claveMes(anio, mes))
  return semanas
}
