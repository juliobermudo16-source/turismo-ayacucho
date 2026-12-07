'use client'

import { useMemo, useState } from 'react'
import Map from '@/components/map/Map'
import { distanceMeters, estimateTravelMinutes, formatDistance, orderByNearest } from '@/lib/geo'

export type PlannerPlace = { id: string; name: string; kind: string; lat: number; lng: number; visitMinutes: number }

export function Planner({ places, initial = [] }: { places: PlannerPlace[]; initial?: string[] }) {
  const [days, setDays] = useState(2)
  // placeId → día (1..n). Los lugares que llegan desde "Guardar en mi itinerario" empiezan en el día 1.
  const [plan, setPlan] = useState<Record<string, number>>(() => Object.fromEntries(initial.map((id) => [id, 1])))
  const [activeDay, setActiveDay] = useState(1)

  const byDay = useMemo(() => {
    const result: { day: number; stops: (PlannerPlace & { legMeters: number; legMinutes: number; legMode: string })[]; totalMeters: number; totalMinutes: number }[] = []
    for (let d = 1; d <= days; d++) {
      const ordered = orderByNearest(places.filter((p) => plan[p.id] === d))
      let totalMeters = 0
      let totalMinutes = 0
      const stops = ordered.map((p, i) => {
        const legMeters = i === 0 ? 0 : distanceMeters(ordered[i - 1], p)
        const travel = estimateTravelMinutes(legMeters)
        const legMinutes = i === 0 ? 0 : travel.minutes
        totalMeters += legMeters
        totalMinutes += legMinutes + p.visitMinutes
        return { ...p, legMeters, legMinutes, legMode: travel.mode }
      })
      result.push({ day: d, stops, totalMeters, totalMinutes })
    }
    return result
  }, [places, plan, days])

  const current = byDay[activeDay - 1] ?? byDay[0]

  function assign(id: string, day: number) {
    setPlan((prev) => {
      const next = { ...prev }
      if (day === 0) delete next[id]
      else next[id] = day
      return next
    })
  }

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[340px_1fr]">
      <section className="rounded-xl border border-line bg-white p-4">
        <label className="label" htmlFor="days">Cantidad de días</label>
        <input id="days" type="number" min={1} max={7} value={days} className="field"
          onChange={(e) => { const n = Math.min(7, Math.max(1, Number(e.target.value) || 1)); setDays(n); setActiveDay((d) => Math.min(d, n)) }} />
        <h2 className="mt-4 font-semibold">Lugares</h2>
        <ul className="mt-2 max-h-[480px] space-y-2 overflow-auto pr-1 text-sm">
          {places.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-2">
              <span><span className="font-medium">{p.name}</span> <span className="text-xs text-muted">· {p.kind}</span></span>
              <select aria-label={`Día para ${p.name}`} value={plan[p.id] ?? 0} onChange={(e) => assign(p.id, Number(e.target.value))} className="field w-24 py-1">
                <option value={0}>—</option>
                {Array.from({ length: days }, (_, i) => <option key={i + 1} value={i + 1}>Día {i + 1}</option>)}
              </select>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <div className="flex flex-wrap gap-2" role="tablist">
          {byDay.map((d) => (
            <button key={d.day} role="tab" aria-selected={activeDay === d.day} onClick={() => setActiveDay(d.day)}
              className={activeDay === d.day ? 'btn-primary' : 'btn-secondary'}>
              Día {d.day} ({d.stops.length})
            </button>
          ))}
        </div>
        {current && current.stops.length > 0 ? (
          <>
            <ol className="mt-4 space-y-2">
              {current.stops.map((s, i) => (
                <li key={s.id} className="rounded-lg border border-line bg-white p-3 text-sm">
                  {i > 0 && <p className="mb-1 text-xs text-muted">↓ {formatDistance(s.legMeters)} · ~{s.legMinutes} min {s.legMode}</p>}
                  <p><span className="mr-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-brand-500 text-xs font-bold text-white">{i + 1}</span>
                    <strong>{s.name}</strong> <span className="text-muted">· {s.kind}{s.visitMinutes ? ` · visita ~${s.visitMinutes} min` : ''}</span></p>
                </li>
              ))}
            </ol>
            <p className="mt-3 text-sm font-semibold">
              Total del día: {formatDistance(current.totalMeters)} · ~{Math.floor(current.totalMinutes / 60)} h {current.totalMinutes % 60} min
            </p>
            <div className="mt-4">
              <Map numbered height={380}
                points={current.stops.map((s) => ({ id: s.id, lat: s.lat, lng: s.lng, title: s.name, subtitle: s.kind, layer: s.kind === 'Atractivo' ? 'ATRACTIVO' : s.kind === 'Restaurante' ? 'RESTAURANTE' : 'ALOJAMIENTO' }))}
                route={current.stops.map((s) => [s.lat, s.lng] as [number, number])} />
            </div>
          </>
        ) : (
          <p className="mt-6 rounded-lg border border-dashed border-line p-8 text-center text-muted">Asigna lugares a este día desde la lista.</p>
        )}
      </section>
    </div>
  )
}
