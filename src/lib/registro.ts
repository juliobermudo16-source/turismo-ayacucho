/**
 * Datos del Directorio Nacional de Prestadores de Servicios Turísticos Calificados (MINCETUR)
 * que se guardan al inicio de la descripción del prestador. Solo datos del establecimiento:
 *   «Hotel (3 Estrellas) · 67 habitaciones · 149 camas. Establecimiento registrado…»
 *   «Restaurante turístico (2 tenedores) · 20 mesas · 84 sillas. Establecimiento registrado…»
 */

export type RegistroHospedaje = {
  tipo: 'hospedaje'
  clase: string
  categoria: string
  estrellas: number
  habitaciones: number
  camas: number
}

export type RegistroRestaurante = {
  tipo: 'restaurante'
  clase: string
  tenedores: number
  turistico: boolean
  mesas: number | null
  sillas: number | null
}

export type Registro = RegistroHospedaje | RegistroRestaurante

const HOSPEDAJE = /^(.+?) \((.+?)\) · (\d+) habitaciones · (\d+) camas/
const RESTAURANTE = /^(Restaurante(?: turístico)?) \((\d) tenedor(?:es)?\)(?: · (\d+) mesas · (\d+) sillas)?/

export function leerRegistro(descripcion: string | null | undefined): Registro | null {
  if (!descripcion) return null
  const h = descripcion.match(HOSPEDAJE)
  if (h) {
    return {
      tipo: 'hospedaje',
      clase: h[1],
      categoria: h[2],
      estrellas: Number(h[2].match(/^(\d) Estrella/)?.[1] ?? 0),
      habitaciones: Number(h[3]),
      camas: Number(h[4]),
    }
  }
  const r = descripcion.match(RESTAURANTE)
  if (r) {
    return {
      tipo: 'restaurante',
      clase: r[1],
      tenedores: Number(r[2]),
      turistico: r[1] === 'Restaurante turístico',
      mesas: r[3] ? Number(r[3]) : null,
      sillas: r[4] ? Number(r[4]) : null,
    }
  }
  return null
}

/** «1 tenedor», «3 tenedores». */
export const textoTenedores = (n: number) => `${n} tenedor${n === 1 ? '' : 'es'}`

/** Línea corta para tarjetas: «Restaurante turístico · 2 tenedores · 20 mesas». */
export function resumenRegistro(r: Registro): string {
  if (r.tipo === 'hospedaje') return `${r.clase} · ${r.categoria} · ${r.habitaciones} habitaciones`
  return [r.clase, textoTenedores(r.tenedores), r.mesas && `${r.mesas} mesas`].filter(Boolean).join(' · ')
}

/** Texto libre de la descripción, sin la línea del registro. */
export function descripcionLibre(descripcion: string | null | undefined): string {
  return (descripcion ?? '')
    .replace(HOSPEDAJE, '')
    .replace(RESTAURANTE, '')
    .replace(/^\.\s*/, '')
    .trim()
}
