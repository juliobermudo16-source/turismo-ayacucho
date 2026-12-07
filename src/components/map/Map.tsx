'use client'

import dynamic from 'next/dynamic'
import type { ComponentProps } from 'react'
import type LeafletMapType from './LeafletMap'

// Leaflet usa `window`: se carga solo en el navegador.
const LeafletMap = dynamic(() => import('./LeafletMap'), {
  ssr: false,
  loading: () => <div className="flex h-full items-center justify-center rounded-[inherit] bg-crema text-sm text-muted">Cargando mapa…</div>,
})

type Props = ComponentProps<typeof LeafletMapType>

/** Reserva la altura del mapa mientras carga, para que la página no salte. */
export default function Map(props: Props) {
  return (
    <div style={{ minHeight: props.height ?? 420 }} className="grid rounded-[inherit]">
      <LeafletMap {...props} />
    </div>
  )
}

export type { MapPoint } from './layers'
