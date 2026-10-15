import { CAMPOS_NUMERICOS, CAMPOS_PERSONALES, sanitizarRegistro, type RegistroHospedaje } from './hospedaje'

export const MAX_FILAS_HOSPEDAJE = 5000
export const MAX_BYTES_HOSPEDAJE = 2 * 1024 * 1024

const CABECERAS_REQUERIDAS = ['anio', 'mes', 'provincia', 'tipo'] as const
const CAMPOS_BASICOS = ['anio', 'mes', 'region', 'provincia', 'distrito', 'tipo'] as const

/** Quita tildes, espacios y signos para comparar cabeceras. */
const normalizar = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9]/g, '').toLowerCase()

/** Divide una línea CSV respetando comillas. Acepta coma o punto y coma. */
function dividirLinea(linea: string, sep: string): string[] {
  const celdas: string[] = []
  let actual = ''
  let entreComillas = false
  for (let i = 0; i < linea.length; i++) {
    const c = linea[i]
    if (c === '"') {
      if (entreComillas && linea[i + 1] === '"') {
        actual += '"'
        i++
      } else entreComillas = !entreComillas
    } else if (c === sep && !entreComillas) {
      celdas.push(actual)
      actual = ''
    } else actual += c
  }
  celdas.push(actual)
  return celdas.map((c) => c.trim())
}

export type ResultadoCsvHospedaje = {
  registros: RegistroHospedaje[]
  errores: string[]
}

/**
 * Lee el CSV de establecimientos anonimizado. Si trae columnas personales,
 * rechaza el archivo completo: no se procesa ninguna fila.
 */
export function leerCsvHospedaje(texto: string): ResultadoCsvHospedaje {
  const lineas = texto.replace(/^﻿/, '').split(/\r?\n/).filter((l) => l.trim() !== '')
  if (lineas.length < 2) return { registros: [], errores: ['El archivo no tiene filas de datos.'] }

  const sep = lineas[0].includes(';') ? ';' : ','
  const cabeceras = dividirLinea(lineas[0], sep).map(normalizar)

  const personales = CAMPOS_PERSONALES.filter((c) => cabeceras.includes(normalizar(c)))
  if (personales.length > 0) {
    return { registros: [], errores: [`El archivo contiene datos personales (${personales.join(', ')}). Quítalos y vuelve a subirlo.`] }
  }
  const faltan = CABECERAS_REQUERIDAS.filter((c) => !cabeceras.includes(c))
  if (faltan.length > 0) return { registros: [], errores: [`Faltan columnas: ${faltan.join(', ')}.`] }

  if (lineas.length - 1 > MAX_FILAS_HOSPEDAJE) {
    return { registros: [], errores: [`El archivo supera ${MAX_FILAS_HOSPEDAJE} filas. Divídelo en partes.`] }
  }

  // Cabecera normalizada -> nombre de campo (p. ej. "arribosextranjeros" -> "arribosExtranjeros")
  const campos = new Map([...CAMPOS_BASICOS, ...CAMPOS_NUMERICOS].map((c) => [normalizar(c), c]))

  const registros: RegistroHospedaje[] = []
  const errores: string[] = []
  lineas.slice(1).forEach((linea, i) => {
    const celdas = dividirLinea(linea, sep)
    const entrada = Object.fromEntries(cabeceras.map((c, j) => [campos.get(c) ?? c, celdas[j] ?? '']))
    const r = sanitizarRegistro(entrada)
    if (r) registros.push(r)
    else errores.push(`Fila ${i + 2}: año, mes, provincia o tipo no válidos.`)
  })
  return { registros, errores }
}
