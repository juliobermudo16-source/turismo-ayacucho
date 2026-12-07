import type { Metadata } from 'next'
import Link from 'next/link'
import Map from '@/components/map/Map'
import { AttractionCard, enlaceComoLlegar, ImagenAtractivo } from '@/components/AttractionCard'
import { listAttractions } from '@/lib/public-data'
import { DISTANCIAS, filtraDistancia, formatearAltitud, formatearDistancia, formatearMiles, formatearTiempo, GRUPOS, grupoDe } from '@/lib/viaje'

export const revalidate = 300

export const metadata: Metadata = {
  title: 'Explora los destinos de Ayacucho',
  description: 'Atractivos arqueológicos, históricos, naturales, religiosos y artesanales de las provincias de Ayacucho, con altitud, distancia y tiempo desde Huamanga.',
  alternates: { canonical: '/atractivos' },
}

export default async function AttractionsPage({ searchParams }: PageProps<'/atractivos'>) {
  const sp = await searchParams
  const q = typeof sp.q === 'string' ? sp.q.trim() : ''
  const grupo = grupoDe(typeof sp.grupo === 'string' ? sp.grupo : undefined)
  const distancia = typeof sp.distancia === 'string' ? sp.distancia : ''
  const view = sp.vista === 'mapa' ? 'mapa' : 'lista'

  const todos = await listAttractions({ sort: 'nombre' })
  const coincide = (a: (typeof todos)[number]) =>
    !q || [a.name, a.district, a.province].some((t) => t?.toLowerCase().includes(q.toLowerCase()))
  const enGrupo = (a: (typeof todos)[number], g = grupo) => g.categorias.length === 0 || (g.categorias as readonly string[]).includes(a.categories?.slug ?? '')
  const items = todos
    .filter((a) => enGrupo(a) && coincide(a) && filtraDistancia(a.road_km, distancia))
    .sort((a, b) => (a.road_km ?? 9999) - (b.road_km ?? 9999))
  const destacado = !q && grupo.clave === 'todos' && !distancia ? todos.find((a) => a.featured) : undefined
  const provincias = new Set(todos.map((a) => a.province).filter(Boolean)).size

  const enlace = (cambios: Record<string, string>) => {
    const u = new URLSearchParams()
    const actual = { q, grupo: grupo.clave === 'todos' ? '' : grupo.clave, distancia, vista: view === 'mapa' ? 'mapa' : '', ...cambios }
    Object.entries(actual).forEach(([k, v]) => v && u.set(k, v))
    const s = u.toString()
    return s ? `/atractivos?${s}` : '/atractivos'
  }

  return (
    <>
      {/* Encabezado */}
      <section className="bg-crema">
        <div className="mx-auto max-w-6xl px-4 pb-10 pt-8">
          <nav aria-label="Ruta de navegación" className="text-xs">
            <Link href="/" className="text-muted hover:underline">Inicio</Link> <span className="text-muted">›</span>{' '}
            <span className="font-semibold text-brand-600">Explora destinos</span>
          </nav>
          <div className="mt-4 grid items-end gap-6 lg:grid-cols-[1fr_auto]">
            <div>
              <h1 className="max-w-xl font-display text-4xl font-semibold leading-tight sm:text-5xl">Explora los destinos de Ayacucho</h1>
              <p className="mt-3 max-w-xl text-muted">
                Desde santuarios preincaicos y cañones de roca hasta talleres artesanales y pozas turquesas en las provincias de la región.
              </p>
            </div>
            <dl className="grid grid-cols-3 divide-x divide-line rounded-2xl border border-line bg-white p-4 shadow-sm">
              {[
                [String(todos.length), 'Destinos'],
                [String(provincias), 'Provincias'],
                ['2 761', 'm s. n. m. en Huamanga'],
              ].map(([v, e]) => (
                <div key={e} className="px-4">
                  <dd className="font-display text-2xl font-semibold text-brand-600">{v}</dd>
                  <dt className="text-xs text-muted">{e}</dt>
                </div>
              ))}
            </dl>
          </div>

          {/* Filtros */}
          <div className="mt-8 flex flex-col gap-3 rounded-2xl border border-line bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por tipo">
              {GRUPOS.map((g) => {
                const n = todos.filter((a) => enGrupo(a, g)).length
                const activo = g.clave === grupo.clave
                return (
                  <Link key={g.clave} href={enlace({ grupo: g.clave === 'todos' ? '' : g.clave })} aria-current={activo}
                    className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${activo ? 'bg-brand-500 text-white' : 'bg-crema text-ink hover:bg-brand-50'}`}>
                    {g.etiqueta} ({n})
                  </Link>
                )
              })}
            </div>
            <form className="flex flex-wrap gap-2" role="search" action="/atractivos">
              {grupo.clave !== 'todos' && <input type="hidden" name="grupo" value={grupo.clave} />}
              {view === 'mapa' && <input type="hidden" name="vista" value="mapa" />}
              <label htmlFor="q" className="sr-only">Buscar por nombre o provincia</label>
              <input id="q" name="q" defaultValue={q} placeholder="Buscar por nombre o provincia" className="field w-56" />
              <label htmlFor="distancia" className="sr-only">Distancia desde Huamanga</label>
              <select id="distancia" name="distancia" defaultValue={distancia} className="field w-auto">
                {DISTANCIAS.map((d) => <option key={d.clave} value={d.clave}>{d.etiqueta}</option>)}
              </select>
              <button className="btn-primary">Buscar</button>
            </form>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-12">
        {/* Destacado */}
        {destacado && view === 'lista' && (
          <section className="mb-12">
            <div className="mb-4 flex items-end justify-between">
              <h2 className="font-display text-2xl font-semibold">Imperdible del mes</h2>
            </div>
            <article className="grid overflow-hidden rounded-2xl border border-line bg-white shadow-sm md:grid-cols-2">
              <div className="relative min-h-72"><ImagenAtractivo a={destacado} sizes="(max-width: 768px) 100vw, 50vw" /></div>
              <div className="flex flex-col p-8">
                <p className="text-xs font-semibold uppercase tracking-wide text-andes-700">Provincia de {destacado.province}</p>
                <h3 className="mt-2 font-display text-3xl font-semibold leading-tight">{destacado.name}</h3>
                {destacado.summary && <p className="mt-3 text-muted">{destacado.summary}</p>}
                <dl className="mt-6 grid grid-cols-3 gap-4 border-t border-line pt-4 text-sm">
                  <div><dt className="text-xs text-muted">Distancia</dt><dd className="font-semibold">{formatearDistancia(destacado.road_km)}</dd></div>
                  <div><dt className="text-xs text-muted">Tiempo</dt><dd className="font-semibold">{formatearTiempo(destacado.road_minutes)}</dd></div>
                  <div><dt className="text-xs text-muted">Altitud</dt><dd className="font-semibold">{formatearAltitud(destacado.altitude_m)}</dd></div>
                </dl>
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <Link href={`/atractivos/${destacado.slug}`} className="btn-primary">Ver ficha y cómo llegar</Link>
                  {destacado.best_season && <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-andes-700">Mejor época: {destacado.best_season}</span>}
                </div>
              </div>
            </article>
          </section>
        )}

        <div className="mb-4 flex items-center justify-between text-sm">
          <p className="text-muted">Mostrando {items.length} destino(s), del más cercano al más lejano</p>
          <div className="flex gap-2" role="group" aria-label="Vista">
            <Link href={enlace({ vista: '' })} aria-current={view === 'lista'} className={view === 'lista' ? 'btn-primary' : 'btn-secondary'}>Lista</Link>
            <Link href={enlace({ vista: 'mapa' })} aria-current={view === 'mapa'} className={view === 'mapa' ? 'btn-primary' : 'btn-secondary'}>Mapa</Link>
          </div>
        </div>

        {items.length === 0 ? (
          <p className="rounded-2xl border border-line bg-white p-8 text-center text-muted">No hay destinos con esos filtros. <Link href="/atractivos" className="font-semibold text-brand-600 hover:underline">Ver todos</Link></p>
        ) : view === 'mapa' ? (
          <Map points={items.map((a) => ({ id: a.id, lat: a.latitude, lng: a.longitude, title: a.name, subtitle: a.categories?.name, href: `/atractivos/${a.slug}`, layer: 'ATRACTIVO', image: a.cover_image_url }))} height={560} cluster titulo="Destinos de Ayacucho" />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((a) => <AttractionCard key={a.id} a={a} />)}
          </div>
        )}
      </div>

      {/* Tabla de tiempos */}
      <section className="bg-crema py-14">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="font-display text-3xl font-semibold">Tiempos, rutas y altitud desde Huamanga</h2>
          <p className="mt-2 max-w-2xl text-muted">Referencia rápida para organizar tus traslados según tu aclimatación a la altura y el tiempo disponible.</p>
          <div className="mt-6 overflow-x-auto rounded-2xl border border-line bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-stone-50 text-xs uppercase text-muted">
                <tr>
                  <th className="p-3">Destino</th><th className="p-3">Provincia</th><th className="p-3 text-right">Distancia</th>
                  <th className="p-3 text-right">Tiempo</th><th className="p-3 text-right">Altitud</th><th className="p-3">Duración sugerida</th><th className="p-3"><span className="sr-only">Ruta</span></th>
                </tr>
              </thead>
              <tbody>
                {[...todos].sort((a, b) => (a.road_km ?? 9999) - (b.road_km ?? 9999)).map((a) => (
                  <tr key={a.id} className="border-t border-line">
                    <td className="p-3 font-semibold"><Link href={`/atractivos/${a.slug}`} className="hover:text-brand-600">{a.name}</Link></td>
                    <td className="p-3 text-muted">{a.province}</td>
                    <td className="p-3 text-right">{formatearDistancia(a.road_km)}</td>
                    <td className="p-3 text-right">{formatearTiempo(a.road_minutes)}</td>
                    <td className="p-3 text-right">{a.altitude_m != null ? formatearMiles(a.altitude_m) : '—'} m</td>
                    <td className="p-3 text-muted">{a.visit_duration}</td>
                    <td className="p-3"><a href={enlaceComoLlegar(a.latitude, a.longitude)} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-brand-600 hover:underline">Ruta ↗</a></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-muted">
            Distancia y tiempo por carretera desde la Plaza Mayor de Huamanga, estimados con OSRM sobre OpenStreetMap; en vías de montaña el tiempo real suele ser mayor. Altitud aproximada según el modelo de terreno SRTM.
          </p>
        </div>
      </section>
    </>
  )
}
