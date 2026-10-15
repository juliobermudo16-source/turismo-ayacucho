import { describe, expect, it } from 'vitest'
import { CAMPOS_PERSONALES, MIN_ESTABLECIMIENTOS, agregarHospedaje, sanitizarRegistro, type EntradaHospedaje } from '@/lib/hospedaje'

const base = (over: Partial<EntradaHospedaje> = {}): EntradaHospedaje => ({
  anio: 2026,
  mes: 9,
  region: 'Ayacucho',
  provincia: 'Huanta',
  distrito: 'Huanta',
  tipo: 'Hotel',
  habitacionesOfertadas: 9,
  plazasOfertadas: 13,
  habitacionesOcupadas: 6,
  arribos: 157,
  arribosExtranjeros: 10,
  arribosNacionales: 147,
  pernoctaciones: 200,
  pernoctacionesExtranjeros: 12,
  pernoctacionesNacionales: 188,
  ...over,
})

describe('sanitizarRegistro', () => {
  it('nunca copia campos personales, aunque vengan en la entrada', () => {
    const entrada = base({
      ruc: '10000000006',
      razonSocial: 'Nombre de persona natural',
      nombreComercial: 'Hospedaje X',
      direccion: 'Av. Ejemplo 123',
      telefono: '999999999',
      email: 'persona@correo.pe',
      web: 'https://ejemplo.pe',
      certificado: 'CERT-1',
      representante: 'Persona Natural',
    })
    const limpio = sanitizarRegistro(entrada) as Record<string, unknown>
    expect(limpio).not.toBeNull()
    for (const campo of CAMPOS_PERSONALES) expect(limpio).not.toHaveProperty(campo)
    expect(JSON.stringify(limpio)).not.toMatch(/10000000006|persona@|Av\. Ejemplo|999999999/)
  })

  it('convierte cifras con texto y las deja en cero si no son válidas', () => {
    const r = sanitizarRegistro(base({ arribos: '1.157', pernoctaciones: 'n/d' }))
    expect(r?.arribos).toBe(1157)
    expect(r?.pernoctaciones).toBe(0)
  })

  it('rechaza registros sin periodo o sin provincia', () => {
    expect(sanitizarRegistro(base({ mes: 13 }))).toBeNull()
    expect(sanitizarRegistro(base({ provincia: '' }))).toBeNull()
  })
})

describe('agregarHospedaje', () => {
  it('suma por provincia, mes y tipo cuando hay suficientes establecimientos', () => {
    const regs = Array.from({ length: MIN_ESTABLECIMIENTOS }, (_, i) =>
      sanitizarRegistro(base({ arribos: 10 + i, distrito: `D${i}` })),
    ).filter((r): r is NonNullable<typeof r> => r !== null)
    const [g] = agregarHospedaje(regs)
    expect(g.publicable).toBe(true)
    expect(g.establecimientos).toBe(MIN_ESTABLECIMIENTOS)
    expect(g.arribos).toBe(10 + 11 + 12 + 13 + 14)
  })

  it('oculta las cifras de grupos con menos de 5 establecimientos', () => {
    const regs = [sanitizarRegistro(base({ arribos: 157 }))].filter((r): r is NonNullable<typeof r> => r !== null)
    const [g] = agregarHospedaje(regs)
    expect(g.publicable).toBe(false)
    expect(g.establecimientos).toBe(1)
    expect(g).not.toHaveProperty('arribos')
  })

  it('separa grupos por tipo de alojamiento', () => {
    const regs = [
      ...Array.from({ length: 5 }, () => sanitizarRegistro(base({ tipo: 'Hotel' }))),
      ...Array.from({ length: 2 }, () => sanitizarRegistro(base({ tipo: 'Hostal' }))),
    ].filter((r): r is NonNullable<typeof r> => r !== null)
    const grupos = agregarHospedaje(regs)
    expect(grupos.map((g) => [g.tipo, g.publicable])).toEqual([
      ['HOSTAL', false],
      ['HOTEL', true],
    ])
  })

  it('la salida no contiene identificadores de establecimiento', () => {
    const regs = Array.from({ length: 5 }, () => sanitizarRegistro(base({ ruc: '20123456789' }))).filter(
      (r): r is NonNullable<typeof r> => r !== null,
    )
    expect(JSON.stringify(agregarHospedaje(regs))).not.toContain('20123456789')
  })
})
