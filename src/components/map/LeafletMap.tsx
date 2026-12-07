'use client'

import 'leaflet/dist/leaflet.css'
import 'react-leaflet-cluster/dist/assets/MarkerCluster.css'
import L from 'leaflet'
import Image from 'next/image'
import { useEffect, useState, type ReactNode } from 'react'
import { Circle, LayersControl, MapContainer, Marker, Polyline, Popup, ScaleControl, TileLayer, useMap } from 'react-leaflet'
import MarkerClusterGroup from 'react-leaflet-cluster'
import { LAYER_COLORS, LAYER_GLYPHS, LAYER_LABELS, type MapPoint } from './layers'

/** Plaza Mayor de Huamanga: centro por defecto y referencia para elegir el fondo. */
const HUAMANGA: [number, number] = [-13.1631, -74.2236]

/**
 * Fondos del mapa, ambos de uso libre con atribución y sin clave de API (ver docs/FUENTES.md):
 * OpenStreetMap estándar y OpenTopoMap (relieve con curvas de nivel, a partir de OSM y SRTM).
 */
const FONDOS = {
  mapa: {
    nombre: 'Mapa (OpenStreetMap)',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    maxZoom: 19,
    subdomains: 'abc',
  },
  relieve: {
    nombre: 'Relieve',
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, SRTM · estilo &copy; <a href="https://opentopomap.org">OpenTopoMap</a> (CC BY-SA)',
    maxZoom: 17,
    subdomains: 'abc',
  },
} as const
export type Fondo = keyof typeof FONDOS

// Marcadores con divIcon y SVG en línea (sin imágenes externas: compatible con la CSP)
const iconCache = new globalThis.Map<string, L.DivIcon>()
function iconFor(layer: string, opts: { label?: string; secundario?: boolean } = {}) {
  const key = `${layer}|${opts.label ?? ''}|${opts.secundario ? 1 : 0}`
  const cached = iconCache.get(key)
  if (cached) return cached
  const color = LAYER_COLORS[layer] ?? '#334155'
  const glyph = LAYER_GLYPHS[layer] ?? LAYER_GLYPHS.ATRACTIVO
  let icon: L.DivIcon
  if (opts.secundario) {
    icon = L.divIcon({
      className: 'mapa-pin mapa-pin--secundario',
      html: `<svg width="26" height="26" viewBox="0 0 26 26"><circle cx="13" cy="13" r="11.5" fill="${color}" stroke="#fff" stroke-width="2.5"/><g transform="translate(6 6) scale(.5833)" fill="#fff">${glyph}</g></svg>`,
      iconSize: [26, 26],
      iconAnchor: [13, 13],
      popupAnchor: [0, -12],
    })
  } else {
    const centro = opts.label
      ? `<text x="17" y="21.5" text-anchor="middle" font-size="13" font-weight="700" fill="#fff" font-family="system-ui,sans-serif">${opts.label}</text>`
      : `<g transform="translate(8 7.6) scale(.75)" fill="#fff">${glyph}</g>`
    icon = L.divIcon({
      className: 'mapa-pin',
      html: `<svg width="34" height="44" viewBox="0 0 34 44"><path d="M17 1C8.2 1 1 8 1 16.6 1 28.4 17 43 17 43s16-14.6 16-26.4C33 8 25.8 1 17 1Z" fill="${color}" stroke="#fff" stroke-width="2"/>${centro}</svg>`,
      iconSize: [34, 44],
      iconAnchor: [17, 43],
      popupAnchor: [0, -38],
    })
  }
  iconCache.set(key, icon)
  return icon
}

function iconoGrupo(cluster: L.MarkerCluster) {
  const n = cluster.getChildCount()
  const size = n < 10 ? 38 : n < 50 ? 44 : 50
  return L.divIcon({
    className: 'mapa-grupo',
    html: `<span style="width:${size}px;height:${size}px">${n}</span>`,
    iconSize: [size, size],
  })
}

/** Encuadra los puntos. Un solo punto se muestra con un zoom que deja ver el entorno (no la calle vacía). */
function Encuadre({ points, zoom }: { points: MapPoint[]; zoom: number }) {
  const map = useMap()
  useEffect(() => {
    if (points.length === 0) return
    if (points.length === 1) {
      map.setView([points[0].lat, points[0].lng], zoom)
      return
    }
    map.fitBounds(L.latLngBounds(points.map((p) => [p.lat, p.lng])), { padding: [48, 48], maxZoom: 15 })
  }, [map, points, zoom])
  return null
}

/** Ajusta el mapa al entrar o salir de pantalla completa. */
function PantallaCompleta({ activa }: { activa: boolean }) {
  const map = useMap()
  useEffect(() => {
    const t = setTimeout(() => map.invalidateSize(), 60)
    if (activa) map.scrollWheelZoom.enable()
    else map.scrollWheelZoom.disable()
    return () => clearTimeout(t)
  }, [map, activa])
  return null
}

const distanciaKm = (a: [number, number], b: [number, number]) =>
  Math.hypot((a[0] - b[0]) * 111, (a[1] - b[1]) * 111 * Math.cos((a[0] * Math.PI) / 180))

/** Fuera de Huamanga el fondo con relieve dice mucho más que un mapa de calles casi vacío. */
function fondoInicial(points: MapPoint[]): Fondo {
  if (points.length === 0) return 'mapa'
  return points.every((p) => distanciaKm([p.lat, p.lng], HUAMANGA) > 8) ? 'relieve' : 'mapa'
}

function Ventana({ p }: { p: MapPoint }) {
  return (
    <div className="w-60">
      {p.image && (
        <div className="relative h-28 bg-crema">
          <Image src={p.image} alt="" fill sizes="240px" className="object-cover" />
          {p.image.includes('/ia-stitch/') && <span className="absolute bottom-1.5 left-1.5 rounded bg-black/60 px-1.5 py-0.5 text-[10px] text-white">Imagen ilustrativa (IA)</span>}
        </div>
      )}
      <div className="px-3.5 pb-3 pt-2.5 pr-8">
        <p className="!m-0 text-[11px] font-semibold uppercase tracking-wide" style={{ color: LAYER_COLORS[p.layer] }}>{LAYER_LABELS[p.layer] ?? p.layer}</p>
        <p className="!m-0 font-display text-base font-semibold leading-snug text-ink">{p.title}</p>
        {p.subtitle && <p className="!m-0 !mt-0.5 text-xs text-muted">{p.subtitle}</p>}
        {p.layer !== 'YO' && (
          <p className="!mb-0 !mt-2 flex gap-3 text-xs font-semibold">
            {p.href && <a href={p.href} className="!text-brand-600 hover:underline">Ver ficha →</a>}
            <a href={`https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`} target="_blank" rel="noopener noreferrer" className="!text-ink hover:underline">
              Cómo llegar ↗
            </a>
          </p>
        )}
      </div>
    </div>
  )
}

export default function LeafletMap({
  points,
  height = 420,
  route,
  radius,
  numbered = false,
  zoom = 13,
  cluster = false,
  fondo,
  titulo = 'Mapa',
}: {
  points: MapPoint[]
  height?: number
  route?: [number, number][]
  radius?: { lat: number; lng: number; meters: number }
  numbered?: boolean
  /** Zoom cuando hay un solo punto. */
  zoom?: number
  /** Agrupa marcadores cercanos (mapas con muchos puntos). */
  cluster?: boolean
  /** Fondo inicial; si no se indica, se elige según la zona. */
  fondo?: Fondo
  /** Título que se muestra en pantalla completa. */
  titulo?: string
}) {
  const [completa, setCompleta] = useState(false)
  const [inicial] = useState<Fondo>(() => fondo ?? fondoInicial(points))
  const center: [number, number] = points[0] ? [points[0].lat, points[0].lng] : HUAMANGA

  useEffect(() => {
    if (!completa) return
    const salir = (e: KeyboardEvent) => e.key === 'Escape' && setCompleta(false)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', salir)
    return () => {
      document.body.style.overflow = overflow
      window.removeEventListener('keydown', salir)
    }
  }, [completa])

  const marcadores: ReactNode[] = points.map((p, i) => (
    <Marker
      key={p.layer + p.id}
      position={[p.lat, p.lng]}
      icon={iconFor(p.layer, { label: numbered ? String(i + 1) : undefined, secundario: p.secundario })}
      title={p.title}
      alt={p.title}
      zIndexOffset={p.secundario ? 0 : 500}
    >
      <Popup className="mapa-ventana" maxWidth={260}>
        <Ventana p={p} />
      </Popup>
    </Marker>
  ))

  return (
    <div className={completa ? 'fixed inset-0 z-[1100] flex flex-col bg-paper p-3 sm:p-5' : 'relative'} role={completa ? 'dialog' : undefined} aria-modal={completa || undefined} aria-label={completa ? titulo : undefined}>
      {completa && (
        <div className="mb-3 flex items-center justify-between gap-3">
          <p className="font-display text-xl font-semibold">{titulo}</p>
          <button type="button" onClick={() => setCompleta(false)} className="btn-secondary">Cerrar mapa ✕</button>
        </div>
      )}
      <div className={completa ? 'relative flex-1 overflow-hidden rounded-2xl' : 'relative'} style={completa ? undefined : { height }}>
        <MapContainer center={center} zoom={zoom} scrollWheelZoom={false} style={{ height: '100%', width: '100%' }} className="rounded-[inherit]">
          <LayersControl position="topright">
            {(Object.keys(FONDOS) as Fondo[]).map((clave) => {
              const f = FONDOS[clave]
              return (
                <LayersControl.BaseLayer key={clave} name={f.nombre} checked={clave === inicial}>
                  <TileLayer url={f.url} attribution={f.attribution} maxZoom={f.maxZoom} subdomains={f.subdomains} />
                </LayersControl.BaseLayer>
              )
            })}
          </LayersControl>
          <ScaleControl position="bottomleft" imperial={false} />
          <Encuadre points={points} zoom={zoom} />
          <PantallaCompleta activa={completa} />
          {radius && (
            <Circle center={[radius.lat, radius.lng]} radius={radius.meters} pathOptions={{ color: '#c2410c', weight: 1.5, dashArray: '4 6', fillColor: '#c2410c', fillOpacity: 0.06 }} />
          )}
          {route && route.length > 1 && <Polyline positions={route} pathOptions={{ color: '#c2410c', weight: 4, dashArray: '6 8' }} />}
          {cluster ? (
            <MarkerClusterGroup chunkedLoading showCoverageOnHover={false} maxClusterRadius={44} spiderfyOnMaxZoom iconCreateFunction={iconoGrupo}>
              {marcadores}
            </MarkerClusterGroup>
          ) : (
            marcadores
          )}
        </MapContainer>
        <button
          type="button"
          onClick={() => setCompleta((v) => !v)}
          className="absolute left-[10px] top-[84px] z-[1000] flex h-[34px] w-[34px] items-center justify-center rounded-[4px] border-2 border-black/20 bg-white text-ink hover:bg-stone-100"
          aria-label={completa ? 'Salir de pantalla completa' : 'Ver el mapa en pantalla completa'}
          title={completa ? 'Salir de pantalla completa' : 'Pantalla completa'}
        >
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
            {completa ? <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" /> : <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />}
          </svg>
        </button>
      </div>
    </div>
  )
}
