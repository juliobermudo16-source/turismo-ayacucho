'use client'

import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Map, { type MapPoint } from '@/components/map/Map'
import { glyphSvg, LAYER_COLORS } from '@/components/map/layers'
import { formatDistance } from '@/lib/geo'

const LAYERS: Record<string, string> = {
  ATRACTIVO: 'Atractivos',
  ALOJAMIENTO: 'Alojamiento',
  RESTAURANTE: 'Restaurantes',
  SERVICIO: 'Agencias y servicios',
  ARTESANIA: 'Artesanía',
  EVENTO: 'Eventos',
}

const PLAZA_MAYOR = { lat: -13.1631, lng: -74.2236 }

type Nearby = { id: string; kind: string; name: string; slug: string; latitude: number; longitude: number; meters: number }

/** Capa del mapa para cada resultado de nearby_places (atractivo o tipo de prestador). */
function capaDe(kind: string): string {
  if (kind === 'ATRACTIVO') return 'ATRACTIVO'
  if (['HOTEL', 'HOSTAL', 'ALOJAMIENTO'].includes(kind)) return 'ALOJAMIENTO'
  if (kind === 'RESTAURANTE') return 'RESTAURANTE'
  if (kind === 'ARTESANO') return 'ARTESANIA'
  return 'SERVICIO'
}

const sinTildes = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

function Icono({ layer, size = 26 }: { layer: string; size?: number }) {
  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center rounded-full"
      style={{ background: LAYER_COLORS[layer] ?? '#334155', width: size, height: size }}
      dangerouslySetInnerHTML={{ __html: glyphSvg(layer, Math.round(size * 0.6)) }}
    />
  )
}

export function MapExplorer({ points }: { points: MapPoint[] }) {
  const searchParams = useSearchParams()
  // Solo se ofrecen las capas que tienen puntos
  const capas = useMemo(() => Object.keys(LAYERS).filter((k) => points.some((p) => p.layer === k)), [points])
  const [active, setActive] = useState<Set<string>>(() => new Set(Object.keys(LAYERS)))
  const [busqueda, setBusqueda] = useState('')
  // Punto de referencia inicial desde la URL (?lat=&lng=), p. ej. desde la ficha de un atractivo
  const [origin, setOrigin] = useState<{ lat: number; lng: number } | null>(() => {
    const lat = Number(searchParams.get('lat'))
    const lng = Number(searchParams.get('lng'))
    return lat && lng ? { lat, lng } : null
  })
  const [radius, setRadius] = useState(3000)
  const [nearby, setNearby] = useState<Nearby[] | null>(null)
  const [status, setStatus] = useState('')

  useEffect(() => {
    if (!origin) return
    const controller = new AbortController()
    fetch(`/api/v1/cercanos?lat=${origin.lat}&lng=${origin.lng}&radio=${radius}`, { signal: controller.signal })
      .then((r) => r.json())
      .then((json) => { setNearby(json.data ?? []); setStatus('') })
      .catch((e) => { if (e.name !== 'AbortError') setStatus('No se pudo consultar lugares cercanos.') })
    return () => controller.abort()
  }, [origin, radius])

  const visible = useMemo(() => {
    const q = sinTildes(busqueda.trim())
    const base = points.filter((p) => active.has(p.layer) && (!q || sinTildes(p.title).includes(q)))
    return origin ? [...base, { id: 'yo', lat: origin.lat, lng: origin.lng, title: 'Punto de referencia', layer: 'YO' }] : base
  }, [points, active, origin, busqueda])
  const cuantos = visible.filter((p) => p.layer !== 'YO').length

  function toggle(layer: string) {
    setActive((prev) => {
      const next = new Set(prev)
      if (next.has(layer)) next.delete(layer)
      else next.add(layer)
      return next
    })
  }

  function locate() {
    if (!navigator.geolocation) return setStatus('Tu navegador no permite geolocalización.')
    setStatus('Obteniendo tu ubicación…')
    navigator.geolocation.getCurrentPosition(
      (pos) => setOrigin({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => {
        setStatus('No se otorgó permiso de ubicación. Usando la Plaza Mayor como referencia.')
        setOrigin(PLAZA_MAYOR)
      },
    )
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="min-w-0">
        <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-line bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Capas del mapa">
            {capas.map((key) => {
              const on = active.has(key)
              return (
                <button key={key} type="button" onClick={() => toggle(key)} aria-pressed={on}
                  className={`flex items-center gap-2 rounded-full border py-1 pl-1 pr-3 text-sm font-semibold transition ${on ? 'border-transparent bg-crema text-ink' : 'border-line bg-white text-muted opacity-60 hover:opacity-100'}`}>
                  <Icono layer={key} size={24} />
                  {LAYERS[key]}
                  <span className="rounded-full bg-white px-1.5 text-xs text-muted">{points.filter((p) => p.layer === key).length}</span>
                </button>
              )
            })}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="sr-only" htmlFor="buscar-mapa">Buscar un lugar en el mapa</label>
            <input id="buscar-mapa" type="search" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar un lugar en el mapa…" className="field max-w-xs" />
            <span className="text-sm text-muted" role="status">{cuantos} {cuantos === 1 ? 'lugar' : 'lugares'} en el mapa</span>
          </div>
        </div>
        <div className="overflow-hidden rounded-2xl border border-line shadow-sm">
          <Map points={visible} height={600} cluster titulo="Mapa turístico de Ayacucho" radius={origin ? { ...origin, meters: radius } : undefined} />
        </div>
        <p className="mt-2 text-xs text-muted">Los números agrupan lugares cercanos: haz clic para acercarte. Cambia el fondo (mapa o relieve) con el botón de capas.</p>
      </div>

      <aside className="h-fit rounded-2xl border border-line bg-white p-5 shadow-sm">
        <h2 className="font-display text-2xl font-semibold">¿Qué hay cerca?</h2>
        <p className="mt-1 text-sm text-muted">Atractivos y servicios publicados alrededor de tu ubicación.</p>
        <div className="mt-4 grid gap-2">
          <button type="button" onClick={locate} className="btn-primary w-full">Usar mi ubicación</button>
          <button type="button" onClick={() => { setStatus(''); setOrigin(PLAZA_MAYOR) }} className="btn-secondary w-full">Desde la Plaza Mayor</button>
        </div>
        <label className="label mt-5" htmlFor="radio">Radio: {formatDistance(radius)}</label>
        <input id="radio" type="range" min={500} max={20000} step={500} value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="w-full accent-brand-500" />
        {status && <p className="mt-3 text-sm text-muted" role="status">{status}</p>}
        {nearby && (
          <ol className="mt-4 divide-y divide-line text-sm">
            {nearby.length === 0 && <li className="py-2 text-muted">Nada publicado en este radio.</li>}
            {nearby.map((n) => (
              <li key={n.kind + n.id} className="flex items-center gap-3 py-2">
                <Icono layer={capaDe(n.kind)} size={22} />
                <a href={n.kind === 'ATRACTIVO' ? `/atractivos/${n.slug}` : `/prestadores/${n.slug}`} className="flex-1 font-semibold hover:text-brand-600">{n.name}</a>
                <span className="whitespace-nowrap text-xs text-muted">{formatDistance(n.meters)}</span>
              </li>
            ))}
          </ol>
        )}
        <p className="mt-4 text-xs text-muted">Distancias en línea recta, calculadas en la base de datos con PostGIS.</p>
      </aside>
    </div>
  )
}
