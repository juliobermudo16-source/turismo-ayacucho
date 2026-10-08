'use client'

import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Map, { type MapPoint } from '@/components/map/Map'
import { LAYER_COLORS } from '@/components/map/layers'
import { formatDistance } from '@/lib/geo'

const LAYERS: Record<string, string> = {
  ATRACTIVO: 'Atractivos',
  ALOJAMIENTO: 'Alojamiento',
  RESTAURANTE: 'Restaurantes',
  SERVICIO: 'Agencias y servicios',
  ARTESANIA: 'Artesanía',
  EVENTO: 'Eventos',
}

type Nearby = { id: string; kind: string; name: string; slug: string; latitude: number; longitude: number; meters: number }

export function MapExplorer({ points }: { points: MapPoint[] }) {
  const searchParams = useSearchParams()
  const [active, setActive] = useState<Set<string>>(new Set(Object.keys(LAYERS)))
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
    const base = points.filter((p) => active.has(p.layer))
    return origin ? [...base, { id: 'yo', lat: origin.lat, lng: origin.lng, title: 'Punto de referencia', layer: 'YO' }] : base
  }, [points, active, origin])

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
        setOrigin({ lat: -13.1631, lng: -74.2236 })
      },
    )
  }

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_300px]">
      <div>
        <fieldset className="mb-3 flex flex-wrap gap-3">
          <legend className="sr-only">Capas</legend>
          {Object.entries(LAYERS).map(([key, label]) => (
            <label key={key} className="flex cursor-pointer items-center gap-2 rounded-full border border-line bg-white px-3 py-1 text-sm">
              <input type="checkbox" checked={active.has(key)} onChange={() => toggle(key)} />
              <span aria-hidden className="inline-block h-3 w-3 rounded-full" style={{ background: LAYER_COLORS[key] }} />
              {label}
            </label>
          ))}
        </fieldset>
        <Map points={visible} height={560} radius={origin ? { ...origin, meters: radius } : undefined} />
      </div>
      <aside className="rounded-xl border border-line bg-white p-4">
        <h2 className="font-semibold">¿Qué hay cerca?</h2>
        <button onClick={locate} className="btn-primary mt-3 w-full">Usar mi ubicación</button>
        <label className="label mt-4" htmlFor="radio">Radio: {formatDistance(radius)}</label>
        <input id="radio" type="range" min={500} max={20000} step={500} value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="w-full" />
        {status && <p className="mt-3 text-sm text-muted" role="status">{status}</p>}
        {nearby && (
          <ol className="mt-4 space-y-2 text-sm">
            {nearby.length === 0 && <li className="text-muted">Nada publicado en este radio.</li>}
            {nearby.map((n) => (
              <li key={n.kind + n.id} className="flex justify-between gap-2 border-b border-line pb-1">
                <a href={n.kind === 'ATRACTIVO' ? `/atractivos/${n.slug}` : `/prestadores/${n.slug}`} className="hover:underline">{n.name}</a>
                <span className="whitespace-nowrap text-muted">{formatDistance(n.meters)}</span>
              </li>
            ))}
          </ol>
        )}
        <p className="mt-4 text-xs text-muted">Distancias calculadas en la base de datos con PostGIS (ST_DWithin / ST_Distance).</p>
      </aside>
    </div>
  )
}
