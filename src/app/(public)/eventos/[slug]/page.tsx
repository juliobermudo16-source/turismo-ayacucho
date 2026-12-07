import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { AttractionCard } from '@/components/AttractionCard'
import { BloqueFecha } from '@/components/BloqueFecha'
import { JsonLd } from '@/components/JsonLd'
import { MapLinks } from '@/components/MapLinks'
import Map from '@/components/map/Map'
import { enlaceGoogleCalendar } from '@/lib/calendario'
import { fechaLima } from '@/lib/calendario-mes'
import { EVENT_CATEGORIES } from '@/lib/domain'
import { distanceMeters, formatDistance } from '@/lib/geo'
import { createPublicClient } from '@/lib/supabase/server'
import { formatDateRange, getEvent, listAttractions, listEvents } from '@/lib/public-data'
import { EMERGENCIAS } from '@/lib/viaje'

export const revalidate = 300

export async function generateStaticParams() {
  const { data } = await createPublicClient().from('events').select('slug').in('status', ['PUBLICADO', 'FINALIZADO']).is('deleted_at', null)
  return (data ?? []).map((e) => ({ slug: e.slug }))
}

export async function generateMetadata({ params }: PageProps<'/eventos/[slug]'>): Promise<Metadata> {
  const e = await getEvent((await params).slug)
  if (!e) return {}
  return { title: e.title, description: e.description?.slice(0, 160), alternates: { canonical: `/eventos/${e.slug}` } }
}

const DIA_MS = 86_400_000
const diasEntre = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / DIA_MS)

/** Cuánto falta, en días de Lima (la página se regenera cada 5 minutos). */
function estadoEvento(inicio: string, fin: string | null, estado: string): string {
  if (estado === 'CANCELADO') return 'Cancelado'
  const hoy = fechaLima(new Date())
  const desde = fechaLima(inicio)
  const hasta = fechaLima(fin ?? inicio)
  if (hoy > hasta || estado === 'FINALIZADO') return 'Ya se realizó'
  if (hoy >= desde) return 'En curso'
  const faltan = diasEntre(hoy, desde)
  return faltan === 1 ? 'Mañana' : `Faltan ${faltan} días`
}

export default async function EventPage({ params }: PageProps<'/eventos/[slug]'>) {
  const e = await getEvent((await params).slug)
  if (!e) notFound()

  const [atractivos, proximos] = await Promise.all([listAttractions({ sort: 'nombre' }), listEvents({ upcomingOnly: true })])
  const categoria = EVENT_CATEGORIES[e.category as keyof typeof EVENT_CATEGORIES] ?? e.category
  const tieneLugar = e.latitude != null && e.longitude != null
  const origen = tieneLugar ? { lat: e.latitude!, lng: e.longitude! } : null
  // "Lucanas y Sucre", "Diversas provincias…": el punto del mapa es solo una referencia
  const variasSedes = /diversas|toda la regi|otras provincias|\by\b/i.test(e.venue ?? '')

  const porDistancia = origen
    ? atractivos
        .map((a) => ({ a, m: distanceMeters(origen, { lat: a.latitude, lng: a.longitude }) }))
        .sort((x, y) => x.m - y.m)
    : []
  // Foto del lugar donde se celebra (un atractivo a menos de 3 km), nunca una foto de otro sitio
  const lugar = porDistancia.find(({ a, m }) => m < 3000 && a.cover_image_url)?.a
  const cercanos = porDistancia.filter(({ m }) => m < 60_000).slice(0, 3)
  const enMapa = porDistancia.filter(({ m }) => m < 25_000).slice(0, 8)
  const otros = proximos.filter((o) => o.slug !== e.slug).slice(0, 3)
  const duracion = diasEntre(fechaLima(e.starts_at), fechaLima(e.ends_at ?? e.starts_at)) + 1

  const datos: [string, string][] = [
    ['Fecha', formatDateRange(e.starts_at, e.ends_at)],
    ['Lugar', e.venue ?? 'Por confirmar'],
    ['Tipo', categoria],
    ['Duración', duracion === 1 ? '1 día' : `${duracion} días`],
    e.organizer ? ['Organiza', e.organizer] : ['Estado', estadoEvento(e.starts_at, e.ends_at, e.status)],
  ]

  return (
    <article>
      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'Event', name: e.title, description: e.description,
        startDate: e.starts_at, endDate: e.ends_at ?? undefined, image: e.cover_image_url ?? undefined,
        eventStatus: e.status === 'CANCELADO' ? 'https://schema.org/EventCancelled' : 'https://schema.org/EventScheduled',
        location: { '@type': 'Place', name: e.venue, address: { '@type': 'PostalAddress', addressRegion: 'Ayacucho', addressCountry: 'PE' } },
        organizer: e.organizer ? { '@type': 'Organization', name: e.organizer } : undefined,
      }} />

      {/* Portada */}
      <header className="relative overflow-hidden bg-gradient-to-br from-brand-700 via-brand-600 to-andes-700 text-white">
        {(e.cover_image_url ?? lugar?.cover_image_url) && (
          <Image src={(e.cover_image_url ?? lugar?.cover_image_url)!} alt="" fill priority sizes="100vw" className="object-cover opacity-70" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-stone-950/90 via-stone-950/45 to-stone-950/10" />
        <div className="relative mx-auto flex min-h-[400px] max-w-6xl flex-col justify-end px-4 pb-10 pt-16">
          <nav aria-label="Ruta de navegación" className="text-xs text-white/80">
            <Link href="/" className="hover:underline">Inicio</Link> › <Link href="/eventos" className="hover:underline">Calendario de eventos</Link> › {e.title}
          </nav>
          <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-end">
            <div className="w-fit"><BloqueFecha inicio={e.starts_at} fin={e.ends_at} grande /></div>
            <div>
              <span className="inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
                {categoria} · {estadoEvento(e.starts_at, e.ends_at, e.status)}
              </span>
              <h1 className="mt-3 max-w-3xl font-display text-4xl font-semibold leading-tight sm:text-5xl">{e.title}</h1>
              <p className="mt-2 text-white/85">{formatDateRange(e.starts_at, e.ends_at)}{e.venue && ` · ${e.venue}`}</p>
            </div>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href={enlaceGoogleCalendar(e)} target="_blank" rel="noopener noreferrer" className="btn-primary">Agregar a Google Calendar</a>
            <a href={`/eventos/${e.slug}/ics`} className="btn border border-white/70 text-white hover:bg-white/10">Descargar .ics (Apple, Outlook, Android)</a>
          </div>
          {!e.cover_image_url && lugar && (
            <p className="mt-4 text-xs text-white/70">Imagen del lugar: {lugar.name}. {lugar.cover_credit}</p>
          )}
        </div>
      </header>

      {/* Datos rápidos */}
      <section className="border-b border-line bg-white">
        <dl className="mx-auto grid max-w-6xl grid-cols-2 gap-4 px-4 py-6 sm:grid-cols-3 lg:grid-cols-5">
          {datos.map(([t, v]) => (
            <div key={t}>
              <dt className="text-xs uppercase tracking-wide text-muted">{t}</dt>
              <dd className="mt-1 font-semibold">{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 lg:grid-cols-[1fr_360px]">
        <div>
          <h2 className="font-display text-2xl font-semibold">Sobre la festividad</h2>
          {e.description ? (
            <p className="mt-3 whitespace-pre-line text-lg leading-relaxed text-ink/90">{e.description}</p>
          ) : (
            <p className="mt-3 text-muted">Aún no se publicó la descripción de este evento.</p>
          )}

          {e.program && (
            <section className="mt-10">
              <h2 className="font-display text-2xl font-semibold">Programa</h2>
              <p className="mt-3 whitespace-pre-line rounded-2xl border border-line bg-white p-5 text-sm">{e.program}</p>
            </section>
          )}

          <section className="mt-10 rounded-2xl border border-amber-200 bg-amber-50 p-5">
            <h2 className="font-display text-xl font-semibold">Antes de viajar</h2>
            <ul className="mt-3 list-inside list-disc space-y-1 text-sm">
              <li>Confirma el programa y los horarios con la municipalidad o la DIRCETUR Ayacucho: las fechas pueden variar cada año.</li>
              <li>En festividades grandes los hospedajes se llenan pronto; reserva con anticipación.</li>
              <li>Respeta las procesiones y ceremonias: pide permiso antes de fotografiar a las personas.</li>
            </ul>
          </section>

          {otros.length > 0 && (
            <section className="mt-10">
              <div className="flex items-end justify-between gap-3">
                <h2 className="font-display text-2xl font-semibold">Otras festividades próximas</h2>
                <Link href="/eventos" className="text-sm font-semibold text-brand-600 hover:underline">Ver calendario →</Link>
              </div>
              <ul className="mt-4 space-y-3">
                {otros.map((o) => (
                  <li key={o.id}>
                    <Link href={`/eventos/${o.slug}`} className="flex gap-4 rounded-2xl border border-line bg-white p-4 shadow-sm transition hover:shadow-md">
                      <BloqueFecha inicio={o.starts_at} fin={o.ends_at} />
                      <span>
                        <span className="text-xs font-semibold text-andes-700">{o.venue}</span>
                        <span className="mt-0.5 block font-display text-lg font-semibold">{o.title}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        {/* Lateral */}
        <aside className="space-y-6">
          {origen && (
            <section className="overflow-hidden rounded-2xl border border-line bg-white">
              <Map
                height={280}
                zoom={variasSedes ? 10 : 14}
                titulo={`Dónde se celebra: ${e.title}`}
                points={[
                  { id: e.id, lat: origen.lat, lng: origen.lng, title: e.title, subtitle: e.venue ?? undefined, layer: 'EVENTO' },
                  ...enMapa.map(({ a, m }) => ({
                    id: a.id, lat: a.latitude, lng: a.longitude, title: a.name, subtitle: `A ${formatDistance(m)} · ${a.categories?.name ?? ''}`,
                    href: `/atractivos/${a.slug}`, layer: 'ATRACTIVO', image: a.cover_image_url, secundario: true,
                  })),
                ]}
              />
              <div className="p-5">
                <h2 className="font-display text-xl font-semibold">Dónde se celebra</h2>
                <p className="mt-1 text-sm text-muted">{e.venue}</p>
                {variasSedes && (
                  <p className="mt-2 rounded-lg bg-crema p-2 text-xs text-muted">Se celebra en varias localidades: el punto del mapa es una referencia, no la sede exacta.</p>
                )}
                {enMapa.length > 0 && <p className="mt-2 text-xs text-muted">Los puntos pequeños son atractivos cercanos.</p>}
                <MapLinks lat={origen.lat} lng={origen.lng} />
              </div>
            </section>
          )}

          <section className="rounded-2xl border border-line bg-white p-5">
            <h2 className="font-display text-xl font-semibold">Planifica tu visita</h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link href="/prestadores?tipo=alojamiento" className="font-semibold hover:text-brand-600">Dónde dormir →</Link><span className="block text-xs text-muted">Hospedajes del registro del MINCETUR</span></li>
              <li><Link href="/gastronomia" className="font-semibold hover:text-brand-600">Qué comer →</Link><span className="block text-xs text-muted">Platos y bebidas típicas de Ayacucho</span></li>
              <li><Link href="/planificador" className="font-semibold hover:text-brand-600">Arma tu itinerario →</Link><span className="block text-xs text-muted">Rutas y circuitos por días</span></li>
            </ul>
          </section>

          <section className="rounded-2xl border border-line bg-white p-5">
            <h2 className="font-display text-xl font-semibold">Emergencias</h2>
            <ul className="mt-3 space-y-1 text-sm">
              {EMERGENCIAS.map((x) => (
                <li key={x.numero} className="flex justify-between"><span>{x.servicio}</span><a href={`tel:${x.numero}`} className="font-semibold text-brand-600">{x.numero}</a></li>
              ))}
            </ul>
          </section>
        </aside>
      </div>

      {cercanos.length > 0 && (
        <section className="bg-crema py-14">
          <div className="mx-auto max-w-6xl px-4">
            <h2 className="font-display text-3xl font-semibold">Qué visitar cerca</h2>
            <p className="mt-1 text-muted">Aprovecha el viaje: destinos a poca distancia de donde se celebra.</p>
            <div className="mt-6 grid gap-6 md:grid-cols-3">
              {cercanos.map(({ a, m }) => (
                <div key={a.id}>
                  <p className="mb-2 text-xs font-semibold text-andes-700">A {formatDistance(m)} en línea recta</p>
                  <AttractionCard a={a} />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </article>
  )
}
