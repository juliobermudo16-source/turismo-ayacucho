/**
 * Zonas y categorías para buscar restaurantes en "Dónde comer".
 * Los distritos vienen del registro del MINCETUR en mayúsculas.
 */
import type { Registro } from './registro'

const normalizar = (s: string | null | undefined) =>
  (s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().trim()

export const ZONAS_COMIDA = [
  { clave: 'huamanga', etiqueta: 'Ciudad de Huamanga', distritos: ['AYACUCHO', 'ANDRES AVELINO CACERES DORREGARAY', 'JESUS NAZARENO', 'SAN JUAN BAUTISTA', 'CARMEN ALTO'] },
  { clave: 'quinua', etiqueta: 'Quinua', distritos: ['QUINUA'] },
  { clave: 'huanta', etiqueta: 'Huanta y Luricocha', distritos: ['HUANTA', 'LURICOCHA'] },
  { clave: 'vilcas', etiqueta: 'Vilcas Huamán y Vischongo', distritos: ['VILCAS HUAMAN', 'VISCHONGO'] },
  { clave: 'puquio', etiqueta: 'Puquio', distritos: ['PUQUIO'] },
] as const

export const OTRAS_ZONAS = { clave: 'otras', etiqueta: 'Otras zonas' } as const

/** Clave de la zona de un distrito ("otras" si no está en la lista). */
export function zonaDe(distrito: string | null | undefined): string {
  const d = normalizar(distrito)
  return ZONAS_COMIDA.find((z) => (z.distritos as readonly string[]).includes(d))?.clave ?? OTRAS_ZONAS.clave
}

export const CATEGORIAS_RESTAURANTE = [
  { clave: 'turistico', etiqueta: 'Restaurante turístico' },
  { clave: '3', etiqueta: '3 a 5 tenedores' },
  { clave: '2', etiqueta: '2 tenedores' },
  { clave: '1', etiqueta: '1 tenedor' },
] as const

/** ¿El restaurante entra en la categoría? Sin categoría elegida, entran todos. */
export function cumpleCategoria(registro: Registro | null, clave: string): boolean {
  if (!clave) return true
  if (registro?.tipo !== 'restaurante') return false
  if (clave === 'turistico') return registro.turistico
  if (clave === '3') return registro.tenedores >= 3
  return registro.tenedores === Number(clave)
}

/** Vistas filtradas en las que puede aparecer el restaurante (para no repetir imágenes seguidas). */
export function vistasDe(p: { district?: string | null }, registro: Registro | null): string[] {
  const vistas = ['todos', `distrito:${normalizar(p.district)}`, `zona:${zonaDe(p.district)}`]
  if (registro?.tipo === 'restaurante') {
    vistas.push(`categoria:${registro.tenedores >= 3 ? 3 : registro.tenedores}`)
    if (registro.turistico) vistas.push('categoria:turistico')
  }
  return vistas
}
