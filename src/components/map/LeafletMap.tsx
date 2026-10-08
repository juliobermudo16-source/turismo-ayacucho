'use client'

import 'leaflet/dist/leaflet.css'
import L from 'leaflet'
import { useEffect } from 'react'
import { Circle, MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from 'react-leaflet'
import { LAYER_COLORS, type MapPoint } from './layers'

// Marcadores con divIcon (sin imágenes externas: compatible con la CSP)
const iconCache = new Map<string, L.DivIcon>()
function iconFor(layer: string, label?: string) {
  const key = layer + (label ?? '')
  if (!iconCache.has(key)) {
    const color = LAYER_COLORS[layer] ?? '#334155'
    iconCache.set(
      key,
      L.divIcon({
        className: '',
        html: `<span style="display:flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:9999px;background:${color};border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.4);color:#fff;font:700 11px sans-serif">${label ?? ''}</span>`,
        iconSize: [26, 26],
        iconAnchor: [13, 13],
        popupAnchor: [0, -12],
      }),
    )
  }
  return iconCache.get(key)!
}

function FitBounds({ points }: { points: MapPoint[] }) {
  const map = useMap()
  useEffect(() => {
    if (points.length === 0) return
    if (points.length === 1) {
      map.setView([points[0].lat, points[0].lng], 15)
      return
    }
    map.fitBounds(L.latLngBounds(points.map((p) => [p.lat, p.lng])), { padding: [40, 40], maxZoom: 15 })
  }, [map, points])
  return null
}

export default function LeafletMap({
  points,
  height = 420,
  route,
  radius,
  numbered = false,
}: {
  points: MapPoint[]
  height?: number
  route?: [number, number][]
  radius?: { lat: number; lng: number; meters: number }
  numbered?: boolean
}) {
  const center: [number, number] = points[0] ? [points[0].lat, points[0].lng] : [-13.1631, -74.2236]
  return (
    <MapContainer center={center} zoom={13} scrollWheelZoom={false} style={{ height, width: '100%' }} className="rounded-lg">
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <FitBounds points={points} />
      {radius && (
        <Circle center={[radius.lat, radius.lng]} radius={radius.meters} pathOptions={{ color: '#0f172a', weight: 1, fillOpacity: 0.05 }} />
      )}
      {route && route.length > 1 && <Polyline positions={route} pathOptions={{ color: '#c2410c', weight: 4, dashArray: '6 8' }} />}
      {points.map((p, i) => (
        <Marker key={p.layer + p.id} position={[p.lat, p.lng]} icon={iconFor(p.layer, numbered ? String(i + 1) : undefined)}>
          <Popup>
            <strong>{p.title}</strong>
            {p.subtitle && <div>{p.subtitle}</div>}
            {p.href && (
              <a href={p.href} className="text-brand-600 underline">
                Ver detalle
              </a>
            )}
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  )
}
