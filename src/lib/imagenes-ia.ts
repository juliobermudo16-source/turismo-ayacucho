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
  '/images/ia-stitch/hospedaje-fachada.webp',
  '/images/ia-stitch/hospedaje-familiar.webp',
  '/images/ia-stitch/hospedaje-jardin-pileta.webp',
  '/images/ia-stitch/hospedaje-moderna.webp',
  '/images/ia-stitch/hospedaje-sala-estar.webp',
  '/images/ia-stitch/hospedaje-pasillo.webp',
  '/images/ia-stitch/hospedaje-balcon.webp',
  '/images/ia-stitch/hospedaje-bano.webp',
]

const CAMPO = [
  '/images/ia-stitch/ecolodge-quinua.webp',
  '/images/ia-stitch/hospedaje-albergue-rural.webp',
  '/images/ia-stitch/hospedaje-casa-rural.webp',
]

/**
 * Platos y bebidas típicos de Ayacucho (no son platos de ese restaurante).
 * Ordenados para que dos imágenes seguidas no muestren el mismo plato.
 */
const PLATOS = [
  '/images/ia-stitch/plato-puca-picante.webp',
  '/images/ia-stitch/plato-mondongo.webp',
  '/images/ia-stitch/plato-cuy-y-qapchi.webp',
  '/images/ia-stitch/plato-pachamanca.webp',
  '/images/ia-stitch/plato-chicha.webp',
  '/images/ia-stitch/plato-cafe-cacao.webp',
  '/images/ia-stitch/plato-macerados.webp',
  '/images/ia-stitch/plato-puca-picante-2.webp',
  '/images/ia-stitch/plato-mondongo-2.webp',
  '/images/ia-stitch/plato-cuy-2.webp',
  '/images/ia-stitch/plato-pachamanca-2.webp',
  '/images/ia-stitch/plato-chicha-molle.webp',
  '/images/ia-stitch/plato-cafe-2.webp',
  '/images/ia-stitch/plato-macerados-2.webp',
  '/images/ia-stitch/plato-chicha-2.webp',
]

const MERCADO = ['/images/ia-stitch/plato-pan-chapla.webp', '/images/ia-stitch/plato-pan-chapla-2.webp']

export const TIPOS_HOSPEDAJE = ['HOTEL', 'HOSTAL', 'ALOJAMIENTO']

type Prestador = { slug: string; type: string; district?: string | null; description?: string | null }

/**
 * Reparte las imágenes por orden de aparición, así dos tarjetas seguidas no repiten imagen.
 * Recibe la lista de prestadores en el orden del directorio (por nombre), de modo que un
 * establecimiento conserva la misma imagen en la portada, el directorio, la ficha y las reservas.
 *
 * Los restaurantes, además, se filtran por zona, distrito y categoría: cada uno evita la imagen
 * del restaurante anterior en cada una de esas vistas (son 5 vistas como máximo y hay 15 imágenes).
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
