import type { Metadata } from 'next'
import Link from 'next/link'
import { listAttractions, listProviders, listRoutes } from '@/lib/public-data'
import { Planner, type PlannerPlace } from './Planner'
import { formatearMiles } from '@/lib/viaje'

export const metadata: Metadata = {
  title: 'Planificador de rutas y circuitos',
  description: 'Circuitos turísticos por duración y cercanía, y un planificador para armar tu itinerario día por día en Ayacucho.',
  alternates: { canonical: '/planificador' },
}

export const revalidate = 300

const FILTROS = [
  { clave: '', etiqueta: 'Todas' },
  { clave: '1-dia', etiqueta: '1 día' },
  { clave: 'varios-dias', etiqueta: '2 a 3 días' },
]

export default async function PlannerPage({ searchParams }: PageProps<'/planificador'>) {
  const sp = await searchParams
  const filtro = typeof sp.duracion === 'string' ? sp.duracion : ''
  const agregar = typeof sp.agregar === 'string' ? sp.agregar : ''

  const [attractions, providers, rutas] = await Promise.all([
    listAttractions(),
    listProviders({ types: ['RESTAURANTE', 'HOTEL', 'HOSTAL', 'ALOJAMIENTO'] }),
    listRoutes(),
  ])
  const porSlug = new Map(attractions.map((a) => [a.slug, a]))
  const visibles = rutas.filter((r) => {
    if (filtro === '1-dia') return r.duration.startsWith('1 día')
    if (filtro === 'varios-dias') return !r.duration.startsWith('1 día')
    return true
  })

  const places: PlannerPlace[] = [
    ...attractions.map((a) => ({ id: a.id, name: a.name, kind: 'Atractivo', lat: a.latitude, lng: a.longitude, visitMinutes: 90 })),
    ...providers
      .filter((p) => p.latitude != null && p.longitude != null)
      .map((p) => ({
        id: p.id, name: p.trade_name, kind: p.type === 'RESTAURANTE' ? 'Restaurante' : 'Alojamiento',
        lat: p.latitude!, lng: p.longitude!, visitMinutes: p.type === 'RESTAURANTE' ? 60 : 0,
      })),
  ]
  const inicial = agregar ? attractions.filter((a) => a.slug === agregar).map((a) => a.id) : []

  return (
    <>
      <section className="bg-crema">
        <div className="mx-auto max-w-6xl px-4 pb-10 pt-8">
          <nav aria-label="Ruta de navegación" className="text-xs">
            <Link href="/" className="text-muted hover:underline">Inicio</Link> <span className="text-muted">›</span>{' '}
            <span className="font-semibold text-brand-600">Planificador de rutas</span>
          </nav>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-6">
            <div>
              <h1 className="max-w-xl font-display text-4xl font-semibold leading-tight sm:text-5xl">{rutas.length} circuitos y corredores turísticos</h1>
              <p className="mt-3 max-w-xl text-muted">Itinerarios por duración y cercanía para recorrer las provincias de Ayacucho sin improvisar los traslados.</p>
            </div>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por duración">
              {FILTROS.map((f) => (
                <Link key={f.clave} href={f.clave ? `/planificador?duracion=${f.clave}` : '/planificador'} aria-current={f.clave === filtro}
                  className={`rounded-full px-4 py-1.5 text-sm font-semibold ${f.clave === filtro ? 'bg-brand-500 text-white' : 'bg-white text-ink hover:bg-brand-50'}`}>
                  {f.etiqueta}{f.clave === '' && ` (${rutas.length})`}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <ul className="grid gap-6 md:grid-cols-2">
          {visibles.map((r) => {
            const paradas = r.attraction_slugs.map((s) => porSlug.get(s)).filter((a) => a != null)
            return (
              <li key={r.slug} id={r.slug} className="scroll-mt-28">
                <article className="flex h-full flex-col rounded-2xl border border-line bg-white p-6 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="rounded-full bg-brand-50 px-2.5 py-0.5 font-semibold text-brand-700">{r.provinces}</span>
                    <span className="text-muted">{r.duration}</span>
                  </div>
                  <h2 className="mt-3 font-display text-2xl font-semibold">Ruta {r.sort}: {r.name}</h2>
                  <p className="mt-2 text-sm text-muted">{r.summary}</p>
                  {r.referencial && (
                    <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">Ruta referencial del documento de especificación: sus lugares aún no tienen ficha verificada en el portal.</p>
                  )}
                  <details className="mt-4 group">
                    <summary className="cursor-pointer text-sm font-semibold text-brand-600">Ver paradas e itinerario</summary>
                    <ol className="mt-3 space-y-2 border-l-2 border-brand-100 pl-4 text-sm">
                      {r.itinerary.split('\n').map((linea) => <li key={linea}>{linea}</li>)}
                    </ol>
                    {paradas.length > 0 && (
                      <ul className="mt-4 flex flex-wrap gap-2">
                        {paradas.map((a) => (
                          <li key={a.slug}><Link href={`/atractivos/${a.slug}`} className="inline-block rounded-full border border-line px-3 py-1 text-xs font-semibold hover:bg-brand-50">{a.name}</Link></li>
                        ))}
                      </ul>
                    )}
                  </details>
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4 text-xs">
                    <span className="text-muted">Altitud máx.: {r.max_altitude_m != null ? formatearMiles(r.max_altitude_m) : '—'} m · {r.best_season}</span>
                    {paradas.length > 0 && <a href={`/planificador?${new URLSearchParams(paradas.slice(0, 1).map((a) => ['agregar', a.slug]))}#armar`} className="font-semibold text-brand-600 hover:underline">Planificar →</a>}
                  </div>
                </article>
              </li>
            )
          })}
        </ul>
      </section>

      <section id="armar" className="scroll-mt-24 bg-crema py-14">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="font-display text-3xl font-semibold">Arma tu propio itinerario</h2>
          <p className="mt-2 max-w-2xl text-muted">
            Elige los lugares de cada día. El orden de visita se sugiere por cercanía; los tiempos son estimaciones
            (distancia en línea recta × 1,4; a pie hasta 1,5 km, vehículo a 30 km/h).
          </p>
          <Planner places={places} initial={inicial} />
        </div>
      </section>
    </>
  )
}
