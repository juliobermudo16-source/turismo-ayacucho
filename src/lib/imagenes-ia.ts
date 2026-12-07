/**
 * Imágenes ilustrativas generadas con IA en Google Stitch para prestadores sin foto propia.
 * No muestran a ningún establecimiento real: siempre se rotulan "Imagen ilustrativa (IA)".
 */
import { leerRegistro } from './registro'
import { vistasDe } from './restaurantes'

const CIUDAD = [
  '/images/ia-stitch/hospedaje-patio-geranios.webp',
  '/images/ia-stitch/hospedaje-matrimonial.webp',
  '/images/ia-stitch/hospedaje-terraza.webp',
  '/images/ia-stitch/hospedaje-recepcion-retablo.webp',
  '/images/ia-stitch/hospedaje-doble-tejados.webp',
  '/images/ia-stitch/hotel-patio.webp',
  '/images/ia-stitch/hospedaje-desayuno.webp',
  '/images/ia-stitch/hotel-habitacion.webp',
  '/images/ia-stitch/hospedaje-literas.webp',
]

const CAMPO = ['/images/ia-stitch/ecolodge-quinua.webp', '/images/ia-stitch/hospedaje-albergue-rural.webp']

/** Platos típicos de Ayacucho (no son platos de ese restaurante). */
const PLATOS = [
  '/images/ia-stitch/plato-puca-picante.webp',
  '/images/ia-stitch/plato-mondongo.webp',
  '/images/ia-stitch/plato-cuy-y-qapchi.webp',
  '/images/ia-stitch/plato-pachamanca.webp',
  '/images/ia-stitch/plato-chicha.webp',
  '/images/ia-stitch/plato-cafe-cacao.webp',
]

const MERCADO = ['/images/ia-stitch/plato-pan-chapla.webp']

export const TIPOS_HOSPEDAJE = ['HOTEL', 'HOSTAL', 'ALOJAMIENTO']

type Prestador = { slug: string; type: string; district?: string | null; description?: string | null }

/**
 * Reparte las imágenes por orden de aparición, así dos tarjetas seguidas no repiten imagen.
 * Recibe la lista de prestadores en el orden del directorio (por nombre), de modo que un
 * establecimiento conserva la misma imagen en la portada, el directorio, la ficha y las reservas.
 *
 * Los restaurantes, además, se filtran por zona, distrito y categoría: cada uno evita la imagen
 * del restaurante anterior en cada una de esas vistas (son 5 vistas como máximo y hay 6 imágenes).
 */
export function imagenesPrestadores(lista: Prestador[]): Map<string, string> {
  const mapa = new Map<string, string>()
  const turnos: Record<string, number> = {}
  const siguiente = (grupo: string, imagenes: string[]) => {
    const n = turnos[grupo] ?? 0
    turnos[grupo] = n + 1
    return imagenes[n % imagenes.length]
  }
  const ultimaPorVista = new Map<string, string>()
  let turnoPlato = 0
  for (const p of lista) {
    if (p.type === 'ALOJAMIENTO') mapa.set(p.slug, siguiente('campo', CAMPO))
    else if (TIPOS_HOSPEDAJE.includes(p.type)) mapa.set(p.slug, siguiente('ciudad', CIUDAD))
    else if (p.type === 'MERCADO') mapa.set(p.slug, siguiente('mercado', MERCADO))
    else if (p.type === 'RESTAURANTE') {
      const vistas = vistasDe(p, leerRegistro(p.description))
      const ocupadas = new Set(vistas.map((v) => ultimaPorVista.get(v)))
      let i = 0
      while (i < PLATOS.length - 1 && ocupadas.has(PLATOS[(turnoPlato + i) % PLATOS.length])) i++
      const imagen = PLATOS[(turnoPlato + i) % PLATOS.length]
      turnoPlato += i + 1
      for (const v of vistas) ultimaPorVista.set(v, imagen)
      mapa.set(p.slug, imagen)
    }
  }
  return mapa
}
