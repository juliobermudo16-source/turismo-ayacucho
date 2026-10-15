import { describe, expect, it } from 'vitest'
import { leerCsvHospedaje } from '@/lib/hospedaje-csv'

const CABECERA = 'anio,mes,region,provincia,distrito,tipo,habitacionesOfertadas,arribos,arribosExtranjeros,arribosNacionales,pernoctaciones'

describe('leerCsvHospedaje', () => {
  it('lee filas anonimizadas con coma o punto y coma', () => {
    const coma = leerCsvHospedaje(`${CABECERA}\n2026,9,Ayacucho,Huanta,Huanta,Hotel,9,157,10,147,200`)
    expect(coma.errores).toEqual([])
    expect(coma.registros[0]).toMatchObject({ provincia: 'HUANTA', arribos: 157, arribosExtranjeros: 10 })

    const puntoYComa = leerCsvHospedaje(CABECERA.replace(/,/g, ';') + '\n2026;9;Ayacucho;Huanta;Huanta;Hotel;9;157;10;147;200')
    expect(puntoYComa.registros).toHaveLength(1)
  })

  it('rechaza el archivo entero si trae columnas personales', () => {
    const r = leerCsvHospedaje(`ruc,${CABECERA}\n10000000006,2026,9,Ayacucho,Huanta,Huanta,Hotel,9,157,10,147,200`)
    expect(r.registros).toEqual([])
    expect(r.errores[0]).toMatch(/datos personales \(ruc\)/)
  })

  it('reporta filas con año o provincia inválidos sin detener el resto', () => {
    const r = leerCsvHospedaje(`${CABECERA}\n2026,9,Ayacucho,Huanta,Huanta,Hotel,9,157,10,147,200\n2026,13,Ayacucho,Huanta,Huanta,Hotel,9,1,0,1,1`)
    expect(r.registros).toHaveLength(1)
    expect(r.errores).toEqual(['Fila 3: año, mes, provincia o tipo no válidos.'])
  })

  it('pide las columnas obligatorias', () => {
    const r = leerCsvHospedaje('anio,mes\n2026,9')
    expect(r.errores[0]).toMatch(/Faltan columnas: provincia, tipo/)
  })
})
