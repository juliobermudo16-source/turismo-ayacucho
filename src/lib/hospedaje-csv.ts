import ExcelJS from 'exceljs'
import { CAMPOS_NUMERICOS, CAMPOS_PERSONALES, sanitizarRegistro, type RegistroHospedaje } from './hospedaje'

export const MAX_FILAS_HOSPEDAJE = 5000
export const MAX_BYTES_HOSPEDAJE = 2 * 1024 * 1024

const CABECERAS_REQUERIDAS = ['anio', 'mes', 'provincia', 'tipo'] as const
const CAMPOS_BASICOS = ['anio', 'mes', 'region', 'provincia', 'distrito', 'tipo'] as const

/** Columnas de la plantilla, en el orden del formulario mensual. */
export const COLUMNAS_PLANTILLA = [
  ...CAMPOS_BASICOS,
  ...CAMPOS_NUMERICOS,
] as const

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

export type ResultadoHospedaje = {
  registros: RegistroHospedaje[]
  errores: string[]
}

/**
 * Valida las filas (la primera es la cabecera) y las convierte en registros anonimizados.
 * Si la cabecera trae columnas personales, rechaza el archivo completo.
 */
export function leerFilasHospedaje(filas: string[][]): ResultadoHospedaje {
  const datos = filas.filter((f) => f.some((c) => c.trim() !== ''))
  if (datos.length < 2) return { registros: [], errores: ['El archivo no tiene filas de datos.'] }

  const cabeceras = datos[0].map(normalizar)

  const personales = CAMPOS_PERSONALES.filter((c) => cabeceras.includes(normalizar(c)))
  if (personales.length > 0) {
    return { registros: [], errores: [`El archivo contiene datos personales (${personales.join(', ')}). Quítalos y vuelve a subirlo.`] }
  }
  const faltan = CABECERAS_REQUERIDAS.filter((c) => !cabeceras.includes(c))
  if (faltan.length > 0) return { registros: [], errores: [`Faltan columnas: ${faltan.join(', ')}. Descarga la plantilla.`] }

  if (datos.length - 1 > MAX_FILAS_HOSPEDAJE) {
    return { registros: [], errores: [`El archivo supera ${MAX_FILAS_HOSPEDAJE} filas. Divídelo en partes.`] }
  }

  // Cabecera normalizada -> nombre de campo (p. ej. "arribosextranjeros" -> "arribosExtranjeros")
  const campos = new Map([...CAMPOS_BASICOS, ...CAMPOS_NUMERICOS].map((c) => [normalizar(c), c]))

  const registros: RegistroHospedaje[] = []
  const errores: string[] = []
  datos.slice(1).forEach((celdas, i) => {
    const entrada = Object.fromEntries(cabeceras.map((c, j) => [campos.get(c) ?? c, (celdas[j] ?? '').trim()]))
    const r = sanitizarRegistro(entrada)
    if (r) registros.push(r)
    else errores.push(`Fila ${i + 2}: año, mes, provincia o tipo no válidos.`)
  })
  return { registros, errores }
}

/** Lee un CSV (coma o punto y coma). */
export function leerCsvHospedaje(texto: string): ResultadoHospedaje {
  const lineas = texto.replace(/^﻿/, '').split(/\r?\n/).filter((l) => l.trim() !== '')
  if (lineas.length === 0) return { registros: [], errores: ['El archivo está vacío.'] }
  const sep = lineas[0].includes(';') ? ';' : ','
  return leerFilasHospedaje(lineas.map((l) => dividirLinea(l, sep)))
}

/** Lee la primera hoja de un .xlsx con el formato del formulario mensual. */
export async function leerXlsxHospedaje(buffer: ArrayBuffer): Promise<ResultadoHospedaje> {
  const libro = new ExcelJS.Workbook()
  const contenido = Buffer.from(new Uint8Array(buffer)) as unknown as Parameters<typeof libro.xlsx.load>[0]
  await libro.xlsx.load(contenido)
  const hoja = libro.worksheets[0]
  if (!hoja) return { registros: [], errores: ['El archivo no tiene hojas.'] }

  const filas: string[][] = []
  hoja.eachRow({ includeEmpty: false }, (row) => {
    const celdas = (row.values as ExcelJS.CellValue[]).slice(1).map((v) => {
      if (v == null) return ''
      if (typeof v === 'object' && 'text' in v) return String(v.text)
      if (typeof v === 'object' && 'result' in v) return String(v.result ?? '')
      return String(v)
    })
    filas.push(celdas)
  })
  return leerFilasHospedaje(filas)
}

/** Plantilla vacía con las columnas del formulario mensual, para que cada área la llene igual. */
export async function generarPlantillaHospedaje(): Promise<ArrayBuffer> {
  const libro = new ExcelJS.Workbook()
  const hoja = libro.addWorksheet('Hospedaje')
  hoja.addRow([...COLUMNAS_PLANTILLA])
  hoja.getRow(1).font = { bold: true }
  hoja.columns = COLUMNAS_PLANTILLA.map((c) => ({ width: Math.max(12, c.length + 2) }))

  const instrucciones = libro.addWorksheet('Instrucciones')
  instrucciones.addRows([
    ['Cómo llenar la plantilla'],
    ['1. Una fila por establecimiento y por mes.'],
    ['2. NO incluyas RUC, razón social, nombre comercial, dirección, teléfono, correo, web, certificado ni representante. El archivo con esas columnas se rechaza.'],
    ['3. anio: año de 4 dígitos. mes: número del 1 al 12. provincia y tipo son obligatorios.'],
    ['4. Las cifras son enteros, sin decimales. Si no hay dato, deja vacío o 0.'],
    ['5. Los grupos (provincia, mes y tipo) con menos de 5 establecimientos no muestran cifras en el sistema.'],
  ])
  instrucciones.getColumn(1).width = 110
  instrucciones.getRow(1).font = { bold: true }

  return libro.xlsx.writeBuffer() as Promise<ArrayBuffer>
}
