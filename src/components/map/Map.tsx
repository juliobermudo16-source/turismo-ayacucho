'use client'

import dynamic from 'next/dynamic'

// Leaflet usa `window`: se carga solo en el navegador.
const Map = dynamic(() => import('./LeafletMap'), {
  ssr: false,
  loading: () => <div className="flex h-[420px] items-center justify-center rounded-lg bg-stone-200 text-muted">Cargando mapa…</div>,
})

export default Map
export type { MapPoint } from './layers'
