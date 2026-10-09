import 'server-only'
import ExcelJS from 'exceljs'
import { z } from 'zod'

export const MAX_FILAS = 1000
export const MAX_BYTES = 1024 * 1024 // 1 MB

const COLUMNAS = ['recurso', 'anio', 'mes', 'local', 'exonerados', 'nacionales', 'extranjeros', 'fuente'] as const

const enteroNoNegativo = z.coerce.number().int().min(0).default(0)

export const filaSchema = z.object({
  recurso: z.string().trim().min(3).max(120),
  anio: z.coerce.number().int().min(2000).max(2100),
  mes: z.coerce.number().int().min(1).max(12),
  local: enteroNoNegativo,
  exonerados: enteroNoNegativo,
  nacionales: enteroNoNegativo,
  extranjeros: enteroNoNegativo,
  fuente: z.string().trim().min(3).max(300),
})

export type FilaEstadistica = {
  recurso: string
  anio: number
  mes: number
  local: number
  exonerados: number
  nacionales: number
  extranjeros: number
  fuente: string
}

export type ResultadoLectura = { filas: FilaEstadistica[]; errores: string[] }

function textoCelda(valor: ExcelJS.CellValue): string {
  if (valor == null) return ''
  if (typeof valor === 'object' && 'text' in valor) return String(valor.text).trim()
  if (typeof valor === 'object' && 'result' in valor) return String(valor.result ?? '').trim()
  return String(valor).trim()
}

/**
 * Lee la primera hoja con el formato de la plantilla:
 * recurso | anio | mes | local | exonerados | nacionales | extranjeros | fuente
 * Si una fila no cumple, se devuelve el error y el archivo no se guarda.
 */
export async function leerEstadisticas(buffer: ArrayBuffer): Promise<ResultadoLectura> {
  const libro = new ExcelJS.Workbook()
  const contenido = Buffer.from(new Uint8Array(buffer)) as unknown as Parameters<typeof libro.xlsx.load>[0]
  await libro.xlsx.load(contenido)
  const hoja = libro.worksheets[0]
  const errores: string[] = []
  if (!hoja) return { filas: [], errores: ['El archivo no tiene hojas.'] }

  // Encabezados en la fila 1, deben coincidir con la plantilla
  const encabezados = (hoja.getRow(1).values as ExcelJS.CellValue[]).slice(1).map((v) => textoCelda(v).toLowerCase())
  const faltan = COLUMNAS.filter((c) => !encabezados.includes(c))
  if (faltan.length) return { filas: [], errores: [`Faltan columnas: ${faltan.join(', ')}. Descarga la plantilla.`] }

  const col = (nombre: string) => encabezados.indexOf(nombre) + 1
  const filas: FilaEstadistica[] = []
  const ultima = hoja.actualRowCount

  for (let n = 2; n <= ultima; n++) {
    const fila = hoja.getRow(n)
    const valores = COLUMNAS.map((c) => textoCelda(fila.getCell(col(c)).value))
    if (valores.every((v) => v === '')) continue // fila vacía

    if (filas.length >= MAX_FILAS) {
      errores.push(`El archivo supera ${MAX_FILAS} filas. Divídelo en partes.`)
      break
    }

    const parsed = filaSchema.safeParse({
      recurso: valores[0],
      anio: valores[1],
      mes: valores[2],
      local: valores[3] || 0,
      exonerados: valores[4] || 0,
      nacionales: valores[5] || 0,
      extranjeros: valores[6] || 0,
      fuente: valores[7],
    })
    if (!parsed.success) {
      const detalle = parsed.error.issues.map((i) => i.message).join('; ')
      errores.push(`Fila ${n}: ${detalle}`)
      continue
    }
    filas.push(parsed.data)
  }

  return { filas, errores }
}

/** Plantilla vacía con instrucciones, para que cada área la llene con el mismo formato. */
export async function generarPlantilla(): Promise<ArrayBuffer> {
  const libro = new ExcelJS.Workbook()
  const hoja = libro.addWorksheet('Estadisticas')
  hoja.addRow([...COLUMNAS])
  hoja.getRow(1).font = { bold: true }
  hoja.columns = [
    { width: 32 }, { width: 8 }, { width: 6 }, { width: 10 }, { width: 12 }, { width: 12 }, { width: 12 }, { width: 60 },
  ]

  const instrucciones = libro.addWorksheet('Instrucciones')
  instrucciones.addRows([
    ['Cómo llenar la plantilla'],
    ['1. Una fila por recurso y por mes. No repitas recurso, año y mes.'],
    ['2. anio: año de 4 dígitos (ej. 2026). mes: número del 1 al 12.'],
    ['3. local, exonerados, nacionales y extranjeros: números enteros, sin puntos ni comas. Si no hay dato, deja 0.'],
    ['4. fuente: indica la institución y la hoja de donde sale el dato (ej. "DIRCETUR-DT, hoja OCCOCHACA 2026").'],
    ['5. No incluyas nombres ni datos de personas naturales.'],
    ['6. El sistema revisa todas las filas antes de guardar. Si una tiene error, no se guarda nada.'],
  ])
  instrucciones.getColumn(1).width = 110
  instrucciones.getRow(1).font = { bold: true }

  return libro.xlsx.writeBuffer() as Promise<ArrayBuffer>
}

/** Excel con los datos guardados para un año, para análisis. */
export async function generarExportacion(filas: FilaEstadistica[] | Array<Record<string, unknown>>, anio: number): Promise<ArrayBuffer> {
  const libro = new ExcelJS.Workbook()
  const hoja = libro.addWorksheet(`Visitantes ${anio}`)
  hoja.addRow(['recurso', 'anio', 'mes', 'local', 'exonerados', 'nacionales', 'extranjeros', 'total', 'fuente'])
  hoja.getRow(1).font = { bold: true }
  for (const f of filas as Array<Record<string, unknown>>) {
    hoja.addRow([f.recurso, f.anio, f.mes, f.local_count, f.exonerados, f.nacionales, f.extranjeros, f.total, f.fuente])
  }
  hoja.columns = [
    { width: 32 }, { width: 8 }, { width: 6 }, { width: 10 }, { width: 12 }, { width: 12 }, { width: 12 }, { width: 10 }, { width: 60 },
  ]
  return libro.xlsx.writeBuffer() as Promise<ArrayBuffer>
}
