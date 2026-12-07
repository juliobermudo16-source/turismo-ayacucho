// Tipos, colores e iconos del mapa, sin dependencia de Leaflet (seguro para importar en servidor).

export type MapPoint = {
  id: string
  lat: number
  lng: number
  title: string
  subtitle?: string
  href?: string
  layer: string
  /** Foto o imagen ilustrativa para la ventana emergente. */
  image?: string | null
  /** Punto de contexto (p. ej. atractivos cercanos en una ficha): se dibuja más pequeño. */
  secundario?: boolean
}

export const LAYER_COLORS: Record<string, string> = {
  ATRACTIVO: '#c2410c',
  ALOJAMIENTO: '#1d4ed8',
  RESTAURANTE: '#b45309',
  SERVICIO: '#7c3aed',
  ARTESANIA: '#be185d',
  EVENTO: '#15803d',
  YO: '#0f172a',
}

export const LAYER_LABELS: Record<string, string> = {
  ATRACTIVO: 'Atractivo',
  ALOJAMIENTO: 'Hospedaje',
  RESTAURANTE: 'Gastronomía',
  SERVICIO: 'Servicio turístico',
  ARTESANIA: 'Artesanía',
  EVENTO: 'Festividad',
  YO: 'Punto de referencia',
}

/** Iconos propios (trazos simples en una cuadrícula de 24×24), en blanco sobre el color de la capa. */
export const LAYER_GLYPHS: Record<string, string> = {
  // Montaña
  ATRACTIVO: '<path d="M2.5 19.5 9 8.5l3.6 6 2.4-3.6 6.5 8.6Z"/><circle cx="17" cy="6" r="2"/>',
  // Cama
  ALOJAMIENTO: '<path d="M3 18.5V6.5h2v7.5h6.5V9H18a3.5 3.5 0 0 1 3.5 3.5v6h-2v-2h-14.5v2Z"/><circle cx="8" cy="10.8" r="2"/>',
  // Plato humeante
  RESTAURANTE: '<path d="M3 12h18a9 9 0 0 1-18 0Z"/><path d="M9 3.5c1 1.2-1 2.3 0 3.5M12 3c1 1.2-1 2.3 0 3.5M15 3.5c1 1.2-1 2.3 0 3.5" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>',
  // Información
  SERVICIO: '<circle cx="12" cy="6" r="2"/><path d="M10 10h4v10h-4Z"/>',
  // Vasija de cerámica
  ARTESANIA: '<path d="M8.5 3h7v2.2l-1.2 1.3c2.8 1.3 4.7 3.8 4.7 7 0 4.1-3.1 7.5-7 7.5s-7-3.4-7-7.5c0-3.2 1.9-5.7 4.7-7L8.5 5.2Z"/>',
  // Estrella
  EVENTO: '<path d="m12 2.8 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.4l6.2-.9Z"/>',
  // Persona
  YO: '<circle cx="12" cy="6.5" r="3.2"/><path d="M5.5 20.5a6.5 6.5 0 0 1 13 0Z"/>',
}

/** SVG del icono de una capa, para usarlo fuera del mapa (leyendas y filtros). */
export function glyphSvg(layer: string, size = 16, color = '#fff'): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${size}" height="${size}" fill="${color}" aria-hidden="true">${LAYER_GLYPHS[layer] ?? LAYER_GLYPHS.ATRACTIVO}</svg>`
}
