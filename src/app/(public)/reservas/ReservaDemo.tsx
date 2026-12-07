'use client'

import Image from 'next/image'
import { useState, type FormEvent } from 'react'

export type HospedajeReserva = { slug: string; nombre: string; tipo: string; distrito: string | null; detalle: string; web: string | null; imagen: string }

const HABITACIONES = [
  { clave: 'simple', nombre: 'Simple', detalle: '1 persona' },
  { clave: 'doble', nombre: 'Doble o matrimonial', detalle: '2 personas' },
  { clave: 'familiar', nombre: 'Familiar', detalle: 'Hasta 4 personas' },
]

/**
 * Módulo de reserva en modo demostración: arma la solicitud y muestra el resumen,
 * pero no envía ni guarda datos. No muestra precios porque no hay tarifas verificadas.
 */
export function ReservaDemo({ hospedajes, inicial }: { hospedajes: HospedajeReserva[]; inicial?: string }) {
  const [slug, setSlug] = useState(inicial && hospedajes.some((h) => h.slug === inicial) ? inicial : hospedajes[0]?.slug ?? '')
  const [llegada, setLlegada] = useState('')
  const [noches, setNoches] = useState(2)
  const [huespedes, setHuespedes] = useState(2)
  const [habitacion, setHabitacion] = useState('doble')
  const [enviado, setEnviado] = useState(false)
  const h = hospedajes.find((x) => x.slug === slug)
  const hab = HABITACIONES.find((x) => x.clave === habitacion)!
  const salida = llegada ? new Date(new Date(`${llegada}T12:00:00`).getTime() + noches * 86400000).toLocaleDateString('es-PE', { day: 'numeric', month: 'long', year: 'numeric' }) : null

  function enviar(e: FormEvent) {
    e.preventDefault()
    setEnviado(true)
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
      <form onSubmit={enviar} className="space-y-6 rounded-2xl border border-line bg-white p-6 shadow-sm">
        <div>
          <label htmlFor="hospedaje" className="label">1. Selecciona el alojamiento</label>
          <select id="hospedaje" value={slug} onChange={(e) => { setSlug(e.target.value); setEnviado(false) }} className="field">
            {hospedajes.map((x) => <option key={x.slug} value={x.slug}>{x.nombre}{x.distrito ? ` — ${x.distrito}` : ''}</option>)}
          </select>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="llegada" className="label">Llegada</label>
            <input id="llegada" type="date" required value={llegada} min={new Date().toISOString().slice(0, 10)} onChange={(e) => { setLlegada(e.target.value); setEnviado(false) }} className="field" />
          </div>
          <div>
            <label htmlFor="noches" className="label">Noches</label>
            <select id="noches" value={noches} onChange={(e) => setNoches(Number(e.target.value))} className="field">
              {[1, 2, 3, 4, 5, 6, 7].map((n) => <option key={n} value={n}>{n} noche{n > 1 ? 's' : ''}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="huespedes" className="label">Huéspedes</label>
            <select id="huespedes" value={huespedes} onChange={(e) => setHuespedes(Number(e.target.value))} className="field">
              {[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n} adulto{n > 1 ? 's' : ''}</option>)}
            </select>
          </div>
        </div>
        <fieldset>
          <legend className="label">2. Tipo de habitación</legend>
          <div className="grid gap-3 sm:grid-cols-3">
            {HABITACIONES.map((x) => (
              <label key={x.clave} className={`cursor-pointer rounded-xl border p-4 ${habitacion === x.clave ? 'border-brand-500 bg-brand-50' : 'border-line hover:bg-crema'}`}>
                <input type="radio" name="habitacion" value={x.clave} checked={habitacion === x.clave} onChange={() => setHabitacion(x.clave)} className="sr-only" />
                <span className="block font-semibold">{x.nombre}</span>
                <span className="text-xs text-muted">{x.detalle}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900">
          Módulo de demostración: la solicitud no se envía al establecimiento y no se piden ni guardan datos personales.
        </p>
        <button className="btn-primary w-full">Solicitar reserva</button>
        {enviado && h && (
          <div role="status" className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-900">
            <p className="font-semibold">Solicitud de demostración lista.</p>
            <p className="mt-1">En la versión real se enviaría a {h.nombre}. Por ahora, para reservar, contacta directamente al establecimiento{h.web ? ' en su página web' : ''}.</p>
            {h.web && <a href={h.web} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block font-semibold underline">Ir a la web de {h.nombre} ↗</a>}
          </div>
        )}
      </form>

      {h && (
        <aside className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
          <div className="relative h-56">
            <Image src={h.imagen} alt="" fill sizes="(max-width: 1024px) 100vw, 40vw" className="object-cover" />
            <span className="absolute left-3 top-3 rounded-full bg-andes-600 px-2.5 py-0.5 text-xs font-semibold text-white">✓ Registro MINCETUR</span>
            <span className="absolute bottom-2 left-2 rounded bg-black/60 px-2 py-0.5 text-[11px] text-white">Imagen ilustrativa (IA)</span>
          </div>
          <div className="p-6">
            <h2 className="font-display text-2xl font-semibold">{h.nombre}</h2>
            <p className="text-sm text-muted">{h.detalle}</p>
            <dl className="mt-4 divide-y divide-line text-sm">
              <div className="flex justify-between py-2"><dt className="text-muted">Habitación</dt><dd className="font-semibold">{hab.nombre}</dd></div>
              <div className="flex justify-between py-2"><dt className="text-muted">Estadía</dt><dd className="font-semibold">{noches} noche{noches > 1 ? 's' : ''} · {huespedes} adulto{huespedes > 1 ? 's' : ''}</dd></div>
              {salida && <div className="flex justify-between py-2"><dt className="text-muted">Salida</dt><dd className="font-semibold">{salida}</dd></div>}
              <div className="flex items-center justify-between py-3"><dt className="font-semibold">Tarifa</dt><dd className="text-right font-display text-lg text-brand-600">Consultar con el establecimiento</dd></div>
            </dl>
            <p className="mt-2 text-xs text-muted">No se muestran precios porque el portal no tiene tarifas verificadas. Módulo de demostración sin cobro en línea.</p>
          </div>
        </aside>
      )}
    </div>
  )
}
