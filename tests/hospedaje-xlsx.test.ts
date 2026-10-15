import ExcelJS from 'exceljs'
import { describe, expect, it } from 'vitest'
import { generarPlantillaHospedaje, leerXlsxHospedaje } from '@/lib/hospedaje-csv'

describe('plantilla y lectura .xlsx de hospedaje', () => {
  it('la plantilla generada se puede leer de vuelta con las mismas columnas (sin filas de datos)', async () => {
    const buffer = await generarPlantillaHospedaje()
    const r = await leerXlsxHospedaje(buffer)
    expect(r.errores).toEqual(['El archivo no tiene filas de datos.'])
  })

  it('lee filas de un .xlsx con el modelo del formulario', async () => {
    const libro = new ExcelJS.Workbook()
    const hoja = libro.addWorksheet('Hospedaje')
    hoja.addRow(['anio', 'mes', 'region', 'provincia', 'distrito', 'tipo', 'arribos', 'pernoctaciones'])
    for (let i = 0; i < 5; i++) hoja.addRow([2026, 9, 'AYACUCHO', 'HUANTA', `D${i}`, 'HOTEL', 10 + i, 20])
    const buffer = (await libro.xlsx.writeBuffer()) as ArrayBuffer
    const r = await leerXlsxHospedaje(buffer)
    expect(r.errores).toEqual([])
    expect(r.registros).toHaveLength(5)
    expect(r.registros[0]).toMatchObject({ provincia: 'HUANTA', arribos: 10, pernoctaciones: 20 })
  })

  it('rechaza un .xlsx con columnas personales', async () => {
    const libro = new ExcelJS.Workbook()
    const hoja = libro.addWorksheet('Hospedaje')
    hoja.addRow(['ruc', 'anio', 'mes', 'provincia', 'tipo'])
    hoja.addRow(['10000000006', 2026, 9, 'HUANTA', 'HOTEL'])
    const r = await leerXlsxHospedaje((await libro.xlsx.writeBuffer()) as ArrayBuffer)
    expect(r.registros).toEqual([])
    expect(r.errores[0]).toMatch(/datos personales \(ruc\)/)
  })
})
