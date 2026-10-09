import ExcelJS from 'exceljs'
import { describe, expect, it, vi } from 'vitest'
import { generarExportacion, generarPlantilla, leerEstadisticas } from '@/lib/estadisticas'

// El módulo es solo de servidor; en pruebas se desactiva la protección
vi.mock('server-only', () => ({}))

async function excelCon(filas: unknown[][]): Promise<ArrayBuffer> {
  const libro = new ExcelJS.Workbook()
  const hoja = libro.addWorksheet('Estadisticas')
  hoja.addRow(['recurso', 'anio', 'mes', 'local', 'exonerados', 'nacionales', 'extranjeros', 'fuente'])
  filas.forEach((f) => hoja.addRow(f))
  return libro.xlsx.writeBuffer() as Promise<ArrayBuffer>
}

describe('lectura de estadísticas', () => {
  it('acepta filas válidas y convierte los números', async () => {
    const buf = await excelCon([['Occochaca (Huanta)', 2026, 1, 124, 0, 649, 2, 'DIRCETUR-DT, hoja OCCOCHACA']])
    const { filas, errores } = await leerEstadisticas(buf)
    expect(errores).toEqual([])
    expect(filas).toHaveLength(1)
    expect(filas[0]).toMatchObject({ recurso: 'Occochaca (Huanta)', anio: 2026, mes: 1, local: 124, nacionales: 649, extranjeros: 2 })
  })

  it('rechaza el archivo completo si una fila tiene error (mes 13)', async () => {
    const buf = await excelCon([
      ['Galeras Pampa', 2026, 1, 0, 0, 140, 18, 'MINCETUR, hoja galeras pampa'],
      ['Galeras Pampa', 2026, 13, 0, 0, 1, 0, 'MINCETUR, hoja galeras pampa'],
    ])
    const { errores } = await leerEstadisticas(buf)
    expect(errores.length).toBeGreaterThan(0)
    expect(errores[0]).toMatch(/Fila 3/)
  })

  it('rechaza números negativos y fuente vacía', async () => {
    const buf = await excelCon([['Pampa', 2026, 2, -5, 0, 1, 1, '']])
    const { errores } = await leerEstadisticas(buf)
    expect(errores.length).toBeGreaterThan(0)
  })

  it('detecta columnas faltantes', async () => {
    const libro = new ExcelJS.Workbook()
    libro.addWorksheet('x').addRow(['recurso', 'anio'])
    const buf = (await libro.xlsx.writeBuffer()) as ArrayBuffer
    const { errores } = await leerEstadisticas(buf)
    expect(errores[0]).toMatch(/Faltan columnas/)
  })

  it('la plantilla vacía no produce filas ni errores', async () => {
    const { filas, errores } = await leerEstadisticas(await generarPlantilla())
    expect(filas).toEqual([])
    expect(errores).toEqual([])
  })

  it('la exportación se puede volver a leer con el mismo formato', async () => {
    const buf = await generarExportacion(
      [{ recurso: 'Galeras Pampa', anio: 2026, mes: 3, local_count: 0, exonerados: 0, nacionales: 112, extranjeros: 1, total: 113, fuente: 'MINCETUR, galeras' }],
      2026,
    )
    const { filas, errores } = await leerEstadisticas(buf)
    expect(errores).toEqual([])
    expect(filas[0]).toMatchObject({ recurso: 'Galeras Pampa', mes: 3, nacionales: 112, extranjeros: 1 })
  })
})
