import { describe, expect, it } from 'vitest'
import { descripcionLibre, leerRegistro, resumenRegistro, textoTenedores } from '@/lib/registro'

const NOTA = 'Establecimiento registrado en el Directorio Nacional de Prestadores de Servicios Turísticos Calificados del MINCETUR.'

describe('leerRegistro', () => {
  it('lee un hospedaje con estrellas, habitaciones y camas', () => {
    expect(leerRegistro(`Hotel (3 Estrellas) · 67 habitaciones · 149 camas. ${NOTA}`)).toEqual({
      tipo: 'hospedaje', clase: 'Hotel', categoria: '3 Estrellas', estrellas: 3, habitaciones: 67, camas: 149,
    })
  })

  it('lee un restaurante turístico con tenedores, mesas y sillas', () => {
    expect(leerRegistro(`Restaurante turístico (2 tenedores) · 20 mesas · 84 sillas. ${NOTA}`)).toEqual({
      tipo: 'restaurante', clase: 'Restaurante turístico', tenedores: 2, turistico: true, mesas: 20, sillas: 84,
    })
  })

  it('lee un restaurante de un tenedor sin capacidad declarada', () => {
    expect(leerRegistro(`Restaurante (1 tenedor). ${NOTA}`)).toEqual({
      tipo: 'restaurante', clase: 'Restaurante', tenedores: 1, turistico: false, mesas: null, sillas: null,
    })
  })

  it('devuelve null si la descripción no viene del registro', () => {
    expect(leerRegistro('Restaurante de comida regional cerca de la Plaza Mayor.')).toBeNull()
    expect(leerRegistro(null)).toBeNull()
  })
})

describe('textos del registro', () => {
  it('escribe tenedores en singular y plural', () => {
    expect(textoTenedores(1)).toBe('1 tenedor')
    expect(textoTenedores(3)).toBe('3 tenedores')
  })

  it('resume restaurantes y hospedajes para las tarjetas', () => {
    expect(resumenRegistro(leerRegistro(`Restaurante turístico (5 tenedores) · 40 mesas · 160 sillas. ${NOTA}`)!)).toBe('Restaurante turístico · 5 tenedores · 40 mesas')
    expect(resumenRegistro(leerRegistro(`Hostal (Sin categoría) · 12 habitaciones · 20 camas. ${NOTA}`)!)).toBe('Hostal · Sin categoría · 12 habitaciones')
  })

  it('separa el texto libre de la línea del registro', () => {
    expect(descripcionLibre(`Restaurante (1 tenedor) · 10 mesas · 40 sillas. ${NOTA}`)).toBe(NOTA)
    expect(descripcionLibre('Comida regional.')).toBe('Comida regional.')
  })
})
