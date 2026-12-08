import { existsSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { imagenesPrestadores } from '@/lib/imagenes-ia'

const lista = (tipo: string, n: number) => Array.from({ length: n }, (_, i) => ({ slug: `${tipo.toLowerCase()}-${i}`, type: tipo, district: 'Ayacucho' }))

describe('imagenesPrestadores', () => {
  const prestadores = [...lista('HOTEL', 17), ...lista('ALOJAMIENTO', 3), ...lista('MERCADO', 2), ...lista('RESTAURANTE', 15)]
  const mapa = imagenesPrestadores(prestadores)

  it('todas las imágenes asignadas existen en public/', () => {
    const faltan = [...new Set(mapa.values())].filter((src) => !existsSync(path.join(process.cwd(), 'public', src)))
    expect(faltan).toEqual([])
  })

  it('no repite imagen mientras queden imágenes sin usar', () => {
    const de = (tipo: string, n: number) => new Set(lista(tipo, n).map((p) => mapa.get(p.slug))).size
    expect(de('HOTEL', 17)).toBe(17)
    expect(de('ALOJAMIENTO', 3)).toBe(3)
    expect(de('MERCADO', 2)).toBe(2)
    expect(de('RESTAURANTE', 15)).toBe(15)
  })

  it('las imágenes de hospedaje y de platos no se mezclan', () => {
    for (const p of lista('HOTEL', 17)) expect(mapa.get(p.slug)).toMatch(/\/(hospedaje|hotel)-/)
    for (const p of lista('RESTAURANTE', 15)) expect(mapa.get(p.slug)).toMatch(/\/plato-/)
  })
})
