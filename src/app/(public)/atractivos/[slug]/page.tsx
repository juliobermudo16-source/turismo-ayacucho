import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { AttractionCard, enlaceComoLlegar } from '@/components/AttractionCard'
import { JsonLd } from '@/components/JsonLd'
import { MapLinks } from '@/components/MapLinks'
import Map from '@/components/map/Map'
import { distanceMeters, formatDistance } from '@/lib/geo'
import { createPublicClient } from '@/lib/supabase/server'
import { getAttraction, listAttractions, listProviders, listRoutes } from '@/lib/public-data'
import { EMERGENCIAS, formatearAltitud, formatearDistancia, formatearTiempo, recomendacionesPorAltitud } from '@/lib/viaje'

export const revalidate = 300

export async function generateStaticParams() {
  const { data } = await createPublicClient().from('attractions').select('slug').eq('status', 'PUBLICADO').is('deleted_at', null)
  return (data ?? []).map((a) => ({ slug: a.slug }))
}

export async function generateMetadata({ params }: PageProps<'/atractivos/[slug]'>): Promise<Metadata> {
  const a = await getAttraction((await params).slug)
  if (!a) return {}
  return {
    title: a.name,
    description: a.summary ?? undefined,
    alternates: { canonical: `/atractivos/${a.slug}` },
    openGraph: { title: a.name, description: a.summary ?? undefined, images: a.cover_image_url ? [a.cover_image_url] : undefined },
  }
}

function youtubeEmbed(url: string | null): string | null {
  if (!url) return null
  const m = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{11})/)
  return m ? `https://www.youtube-nocookie.com/embed/${m[1]}` : null
}

type FotoGaleria = { src: string; credit: string }
const esGaleria = (v: unknown): v is FotoGaleria[] =>
  Array.isArray(v) && v.every((f) => f && typeof f === 'object' && typeof (f as FotoGaleria).src === 'string')

const DIFICULTAD: Record<string, string> = { BAJA: 'Baja', MEDIA: 'Media', ALTA: 'Alta' }
const normalizar = (s: string | null | undefined) => (s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

/** Partes de la descripción: el texto y, aparte, la línea de fuentes. */
function separarFuentes(texto: string | null) {
  if (!texto) return { cuerpo: '', fuentes: '' }
  const partes = texto.split(/\n\n(?=(?:Fuentes?|Ubicación|Coordenadas):)/)
  return { cuerpo: partes[0], fuentes: partes.slice(1).join(' ') }
}

export default async function AttractionPage({ params }: PageProps<'/atractivos/[slug]'>) {
  const a = await getAttraction((await params).slug)
  if (!a) notFound()

  const [todos, rutas, hospedajes] = await Promise.all([
    listAttractions({ sort: 'nombre' }),
    listRoutes(),
    listProviders({ types: ['HOTEL', 'HOSTAL', 'ALOJAMIENTO'] }),
  ])
  const video = youtubeEmbed(a.video_url)
  const recomendacion = recomendacionesPorAltitud(a.altitude_m)
  const galeria = esGaleria(a.gallery) ? a.gallery : []
  const { cuerpo, fuentes } = separarFuentes(a.description)
  const rutasDelLugar = rutas.filter((r) => r.attraction_slugs.includes(a.slug))
  const cercanos = todos
    .filter((o) => o.slug !== a.slug)
    .map((o) => ({ o, m: distanceMeters({ lat: a.latitude, lng: a.longitude }, { lat: o.latitude, lng: o.longitude }) }))
    .sort((x, y) => x.m - y.m)
    .slice(0, 3)
  const hospedajesDistrito = hospedajes.filter((h) => normalizar(h.district) === normalizar(a.district)).slice(0, 4)

  const datos: [string, string][] = [
    ['Altitud aproximada', formatearAltitud(a.altitude_m)],
    ['Distancia desde Huamanga', formatearDistancia(a.road_km)],
    ['Tiempo estimado', formatearTiempo(a.road_minutes)],
    ['Mejor época', a.best_season ?? 'Sin dato'],
    ['Duración sugerida', a.visit_duration ?? 'Sin dato'],
    a.difficulty ? ['Dificultad', DIFICULTAD[a.difficulty]] : ['Provincia', a.province ?? 'Sin dato'],
  ]
  const extras: [string, string | null][] = [
    ['Historia y cultura', a.history],
    ['Cómo llegar', a.how_to_get_there],
    ['Horario', a.schedule],
    ['Tarifas', a.prices],
    ['Servicios', a.services],
    ['Accesibilidad', a.accessibility],
    ['Contacto', a.contact],
  ]

  return (
    <article>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'TouristAttraction',
          name: a.name,
          description: a.summary ?? a.description,
          image: a.cover_image_url ?? undefined,
          address: { '@type': 'PostalAddress', addressLocality: a.district, addressRegion: 'Ayacucho', addressCountry: 'PE' },
          geo: { '@type': 'GeoCoordinates', latitude: a.latitude, longitude: a.longitude },
        }}
      />

      {/* Portada */}
      <header className="relative min-h-[420px] overflow-hidden bg-stone-900 text-white">
        {a.cover_image_url && (
          <Image src={a.cover_image_url} alt={`Fotografía de ${a.name}`} fill priority sizes="100vw" className="object-cover opacity-80" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-stone-950/90 via-stone-950/40 to-transparent" />
        <div className="relative mx-auto flex min-h-[420px] max-w-6xl flex-col justify-end px-4 pb-10">
          <nav aria-label="Ruta de navegación" className="text-xs text-white/80">
            <Link href="/" className="hover:underline">Inicio</Link> › <Link href="/atractivos" className="hover:underline">Explora destinos</Link> › {a.name}
          </nav>
          <span className="mt-4 w-fit rounded-full bg-brand-500 px-3 py-1 text-xs font-semibold">{a.categories?.name}</span>
          <h1 className="mt-3 max-w-3xl font-display text-4xl font-semibold leading-tight sm:text-5xl">{a.name}</h1>
          <p className="mt-2 text-white/85">{[a.district, a.province && `provincia de ${a.province}`, 'Ayacucho'].filter(Boolean).join(' · ')}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href={`/planificador?agregar=${a.slug}#armar`} className="btn-primary">Guardar en mi itinerario</Link>
            <a href={enlaceComoLlegar(a.latitude, a.longitude)} target="_blank" rel="noopener noreferrer" className="btn border border-white/70 text-white hover:bg-white/10">Ver ruta ↗</a>
          </div>
          {a.cover_credit && <p className="mt-4 text-xs text-white/70">{a.cover_credit}</p>}
        </div>
      </header>

      {/* Datos rápidos */}
      <section className="border-b border-line bg-white">
        <dl className="mx-auto grid max-w-6xl grid-cols-2 gap-4 px-4 py-6 sm:grid-cols-3 lg:grid-cols-6">
          {datos.map(([t, v]) => (
            <div key={t}>
              <dt className="text-xs uppercase tracking-wide text-muted">{t}</dt>
              <dd className="mt-1 font-semibold">{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 lg:grid-cols-[1fr_340px]">
        <div>
          <h2 className="font-display text-2xl font-semibold">Sobre este lugar</h2>
          {a.summary && <p className="mt-3 text-lg">{a.summary}</p>}
          {cuerpo && <p className="mt-4 whitespace-pre-line text-ink/90">{cuerpo}</p>}

          {extras.some(([, v]) => v) && (
            <dl className="mt-8 grid gap-4 sm:grid-cols-2">
              {extras.filter(([, v]) => v).map(([t, v]) => (
                <div key={t} className="rounded-2xl border border-line bg-white p-5">
                  <dt className="text-sm font-semibold text-andes-700">{t}</dt>
                  <dd className="mt-1 whitespace-pre-line text-sm">{v}</dd>
                </div>
              ))}
            </dl>
          )}

          {galeria.length > 0 && (
            <section className="mt-10">
              <h2 className="font-display text-2xl font-semibold">Galería</h2>
              <ul className="mt-4 grid gap-4 sm:grid-cols-2">
                {galeria.map((f) => (
                  <li key={f.src} className="overflow-hidden rounded-2xl border border-line bg-white">
                    <div className="relative aspect-[16/10]">
                      <Image src={f.src} alt={`Imagen de ${a.name}`} fill sizes="(max-width: 640px) 100vw, 400px" className="object-cover" />
                      {f.credit.includes('IA') && <span className="absolute bottom-2 left-2 rounded bg-black/60 px-2 py-0.5 text-[11px] text-white">Imagen ilustrativa (IA)</span>}
                    </div>
                    <p className="p-3 text-xs text-muted">{f.credit}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {video && (
            <div className="mt-10 aspect-video overflow-hidden rounded-2xl">
              <iframe src={video} title={`Video de ${a.name}`} className="h-full w-full" allowFullScreen loading="lazy" />
            </div>
          )}

          {rutasDelLugar.length > 0 && (
            <section className="mt-10">
              <h2 className="font-display text-2xl font-semibold">Rutas que incluyen este lugar</h2>
              <ul className="mt-4 grid gap-4 sm:grid-cols-2">
                {rutasDelLugar.map((r) => (
                  <li key={r.slug}>
                    <Link href={`/planificador#${r.slug}`} className="block rounded-2xl border border-line bg-white p-5 transition hover:shadow-md">
                      <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">{r.duration}</p>
                      <p className="mt-1 font-display text-lg font-semibold">{r.name}</p>
                      <p className="mt-1 text-sm text-muted">{r.summary}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {fuentes && <p className="mt-10 border-t border-line pt-4 text-xs text-muted">{fuentes}</p>}
        </div>

        {/* Lateral */}
        <aside className="space-y-6">
          <section className="overflow-hidden rounded-2xl border border-line bg-white">
            <Map
              height={260}
              titulo={`Ubicación de ${a.name}`}
              points={[
                { id: a.id, lat: a.latitude, lng: a.longitude, title: a.name, subtitle: a.categories?.name, layer: 'ATRACTIVO', image: a.cover_image_url },
                ...cercanos.filter(({ m }) => m < 15_000).map(({ o, m }) => ({
                  id: o.id, lat: o.latitude, lng: o.longitude, title: o.name, subtitle: `A ${formatDistance(m)} · ${o.categories?.name ?? ''}`,
                  href: `/atractivos/${o.slug}`, layer: 'ATRACTIVO', image: o.cover_image_url, secundario: true,
                })),
              ]}
            />
            <div className="p-5">
              <h2 className="font-display text-xl font-semibold">Cómo llegar</h2>
              <p className="mt-1 text-sm text-muted">
                {a.road_km ? `${formatearDistancia(a.road_km)} por carretera desde la Plaza Mayor de Huamanga, unos ${formatearTiempo(a.road_minutes)} en vehículo.` : 'En el centro de Huamanga.'}
              </p>
              <MapLinks lat={a.latitude} lng={a.longitude} />
              <p className="mt-3 text-xs text-muted">
                <Link href={`/mapa?lat=${a.latitude}&lng=${a.longitude}`} className="underline">¿Qué hay cerca?</Link> · {a.latitude.toFixed(5)}, {a.longitude.toFixed(5)}
              </p>
            </div>
          </section>

          {recomendacion && (
            <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
              <h2 className="font-display text-xl font-semibold">Recomendaciones para tu visita</h2>
              <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-amber-800">{recomendacion.zona} · {recomendacion.rango}</p>
              <ul className="mt-3 list-inside list-disc space-y-1 text-sm">
                {recomendacion.consejos.map((c) => <li key={c}>{c}</li>)}
              </ul>
            </section>
          )}

          {hospedajesDistrito.length > 0 && (
            <section className="rounded-2xl border border-line bg-white p-5">
              <h2 className="font-display text-xl font-semibold">Dónde dormir cerca</h2>
              <ul className="mt-3 space-y-2 text-sm">
                {hospedajesDistrito.map((h) => (
                  <li key={h.id}>
                    <Link href={`/prestadores/${h.slug}`} className="font-semibold hover:text-brand-600">{h.trade_name}</Link>
                    <span className="block text-xs text-muted">{h.description?.split('.')[0]}</span>
                    <Link href={`/reservas?hospedaje=${h.slug}`} className="text-xs font-semibold text-brand-600 hover:underline">Solicitar reserva →</Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="rounded-2xl border border-line bg-white p-5">
            <h2 className="font-display text-xl font-semibold">Emergencias</h2>
            <ul className="mt-3 space-y-1 text-sm">
              {EMERGENCIAS.map((e) => (
                <li key={e.numero} className="flex justify-between"><span>{e.servicio}</span><a href={`tel:${e.numero}`} className="font-semibold text-brand-600">{e.numero}</a></li>
              ))}
            </ul>
          </section>
        </aside>
      </div>

      {/* Cercanos */}
      <section className="bg-crema py-14">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="font-display text-3xl font-semibold">Cerca de {a.name}</h2>
          <p className="mt-1 text-muted">Otros destinos a corta distancia, para aprovechar el mismo viaje.</p>
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            {cercanos.map(({ o, m }) => (
              <div key={o.id}>
                <p className="mb-2 text-xs font-semibold text-andes-700">A {formatDistance(m)} en línea recta</p>
                <AttractionCard a={o} />
              </div>
            ))}
          </div>
          <p className="mt-6 text-center">
            <a href={enlaceComoLlegar(a.latitude, a.longitude)} target="_blank" rel="noopener noreferrer" className="btn-primary">Abrir la ruta en Google Maps ↗</a>
          </p>
        </div>
      </section>
    </article>
  )
}
