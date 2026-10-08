// Tipos y colores del mapa, sin dependencia de Leaflet (seguro para importar en servidor).

export type MapPoint = {
  id: string
  lat: number
  lng: number
  title: string
  subtitle?: string
  href?: string
  layer: string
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
