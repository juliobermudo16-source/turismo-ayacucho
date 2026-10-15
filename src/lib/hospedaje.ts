/**
 * Formulario mensual de establecimientos de hospedaje (MINCETUR).
 * Solo se conservan campos agregables. Los identificadores (RUC, razón social,
 * dirección, teléfono, correo…) se descartan antes de cualquier cálculo o guardado.
 */

/** Umbral: por debajo de este número de establecimientos no se publica el agregado. */
export const MIN_ESTABLECIMIENTOS = 5

/** Campos que nunca deben llegar a la base de datos. */
export const CAMPOS_PERSONALES = [
  'ruc',
  'razonSocial',
  'nombreComercial',
  'direccion',
  'telefono',
  'email',
  'web',
  'certificado',
  'representante',
] as const

/** Campos numéricos que sí se agregan. */
export const CAMPOS_NUMERICOS = [
  'habitacionesOfertadas',
  'plazasOfertadas',
  'habitacionesOcupadas',
  'arribos',
  'arribosExtranjeros',
  'arribosNacionales',
  'pernoctaciones',
  'pernoctacionesExtranjeros',
  'pernoctacionesNacionales',
] as const

export type CampoNumerico = (typeof CAMPOS_NUMERICOS)[number]

/** Registro ya limpio: solo ubicación, tipo, periodo y cifras. */
export type RegistroHospedaje = {
  anio: number
  mes: number
  region: string
  provincia: string
  distrito: string
  tipo: string
} & Record<CampoNumerico, number>

/** Entrada cruda (por ejemplo, lo que se extrae del formulario). Puede traer campos personales. */
export type EntradaHospedaje = Record<string, unknown>

/** Las cifras del formulario son conteos enteros: puntos y comas se tratan como separadores de miles. */
function numero(v: unknown): number {
  if (typeof v === 'number') return Number.isFinite(v) && v >= 0 ? Math.round(v) : 0
  const digitos = String(v ?? '').replace(/[.,\s]/g, '')
  const n = Number(digitos)
  return /^\d+$/.test(digitos) && Number.isFinite(n) ? n : 0
}

function texto(v: unknown): string {
  return String(v ?? '').trim()
}

/**
 * Descarta todo lo que no esté en la lista blanca. Un campo personal nunca se copia.
 * Devuelve null si faltan datos mínimos de ubicación o de periodo.
 */
export function sanitizarRegistro(entrada: EntradaHospedaje): RegistroHospedaje | null {
  const anio = numero(entrada.anio)
  const mes = numero(entrada.mes)
  const provincia = texto(entrada.provincia).toUpperCase()
  const distrito = texto(entrada.distrito).toUpperCase()
  const region = texto(entrada.region).toUpperCase()
  const tipo = texto(entrada.tipo).toUpperCase()
  if (anio < 2000 || anio > 2100 || mes < 1 || mes > 12 || !provincia || !tipo) return null

  const cifras = Object.fromEntries(CAMPOS_NUMERICOS.map((c) => [c, numero(entrada[c])])) as Record<CampoNumerico, number>
  return { anio, mes, region, provincia, distrito, tipo, ...cifras }
}

export type AgregadoHospedaje = {
  anio: number
  mes: number
  provincia: string
  tipo: string
  establecimientos: number
  /** false cuando hay menos de MIN_ESTABLECIMIENTOS: las cifras no se publican. */
  publicable: boolean
} & Partial<Record<CampoNumerico, number>>

/**
 * Agrega por año, mes, provincia y tipo. Los grupos con pocos establecimientos
 * quedan marcados como no publicables y sin cifras.
 */
export function agregarHospedaje(registros: RegistroHospedaje[], minimo = MIN_ESTABLECIMIENTOS): AgregadoHospedaje[] {
  const grupos = new Map<string, RegistroHospedaje[]>()
  for (const r of registros) {
    const clave = `${r.anio}|${r.mes}|${r.provincia}|${r.tipo}`
    grupos.set(clave, [...(grupos.get(clave) ?? []), r])
  }

  return [...grupos.values()]
    .map((g) => {
      const base = { anio: g[0].anio, mes: g[0].mes, provincia: g[0].provincia, tipo: g[0].tipo, establecimientos: g.length }
      if (g.length < minimo) return { ...base, publicable: false }
      const sumas = Object.fromEntries(CAMPOS_NUMERICOS.map((c) => [c, g.reduce((a, r) => a + r[c], 0)])) as Record<CampoNumerico, number>
      return { ...base, publicable: true, ...sumas }
    })
    .sort((a, b) => a.anio - b.anio || a.mes - b.mes || a.provincia.localeCompare(b.provincia, 'es') || a.tipo.localeCompare(b.tipo, 'es'))
}
