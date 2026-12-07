/**
 * Imágenes ilustrativas generadas con IA en Google Stitch para hospedajes sin foto propia.
 * No muestran a ningún establecimiento real: siempre se rotulan "Imagen ilustrativa (IA)".
 */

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

export const TIPOS_HOSPEDAJE = ['HOTEL', 'HOSTAL', 'ALOJAMIENTO']

/**
 * Reparte las imágenes por orden de aparición, así dos tarjetas seguidas no repiten imagen.
 * Recibe la lista completa de hospedajes en el orden del directorio (por nombre), de modo que
 * un establecimiento conserva la misma imagen en la portada, el directorio y las reservas.
 */
export function imagenesHospedaje(lista: { slug: string; type: string }[]): Map<string, string> {
  const mapa = new Map<string, string>()
  let ciudad = 0
  let campo = 0
  for (const p of lista) {
    if (!TIPOS_HOSPEDAJE.includes(p.type)) continue
    mapa.set(p.slug, p.type === 'ALOJAMIENTO' ? CAMPO[campo++ % CAMPO.length] : CIUDAD[ciudad++ % CIUDAD.length])
  }
  return mapa
}
