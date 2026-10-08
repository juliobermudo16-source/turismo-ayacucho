import type { MetadataRoute } from 'next'

// PWA-ready: manifest instalable. El service worker (cache offline) queda para una fase posterior.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Turismo Ayacucho',
    short_name: 'Turismo',
    description: 'Atractivos, prestadores, eventos y mapa turístico de Ayacucho.',
    start_url: '/',
    display: 'standalone',
    background_color: '#fafaf9',
    theme_color: '#c2410c',
    lang: 'es-PE',
    icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
  }
}
