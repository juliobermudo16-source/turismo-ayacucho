import Link from 'next/link'
import { PlaceCard } from '@/components/PlaceCard'
import { EVENT_CATEGORIES } from '@/lib/domain'
import { formatDateRange, listAttractions, listEvents } from '@/lib/public-data'

export const revalidate = 300

export default async function HomePage() {
  const [attractions, events] = await Promise.all([listAttractions({ sort: 'recientes' }), listEvents({ upcomingOnly: true })])

  return (
    <>
      <section className="bg-gradient-to-br from-brand-600 via-brand-500 to-amber-500 text-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:py-24">
          <p className="text-sm font-semibold uppercase tracking-widest text-white/80">Ayacucho · Perú</p>
          <h1 className="mt-2 max-w-2xl text-4xl font-bold leading-tight sm:text-5xl">Historia viva, arte popular y paisajes andinos</h1>
          <p className="mt-4 max-w-xl text-lg text-white/90">
            Explora atractivos turísticos, encuentra dónde dormir y comer, y arma tu itinerario día por día.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/atractivos" className="btn bg-white text-brand-700 hover:bg-brand-50">Qué visitar</Link>
            <Link href="/mapa" className="btn border border-white/70 text-white hover:bg-white/10">Ver mapa</Link>
            <Link href="/planificador" className="btn border border-white/70 text-white hover:bg-white/10">Planificar viaje</Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <div className="mb-6 flex items-end justify-between">
          <h2 className="text-2xl font-bold">Atractivos destacados</h2>
          <Link href="/atractivos" className="text-sm font-semibold text-brand-600 hover:underline">Ver todos →</Link>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {attractions.slice(0, 6).map((a) => (
            <PlaceCard key={a.id} href={`/atractivos/${a.slug}`} title={a.name} subtitle={a.district} text={a.summary}
              image={a.cover_image_url} badge={a.categories?.name} />
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-4">
        <div className="mb-6 flex items-end justify-between">
          <h2 className="text-2xl font-bold">Próximos eventos</h2>
          <Link href="/eventos" className="text-sm font-semibold text-brand-600 hover:underline">Agenda completa →</Link>
        </div>
        {events.length === 0 ? (
          <p className="text-muted">No hay eventos próximos publicados.</p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2">
            {events.slice(0, 4).map((e) => (
              <li key={e.id}>
                <Link href={`/eventos/${e.slug}`} className="block rounded-xl border border-line bg-white p-4 hover:shadow-md">
                  <p className="text-xs font-semibold uppercase text-andes-700">{EVENT_CATEGORIES[e.category as keyof typeof EVENT_CATEGORIES]}</p>
                  <p className="font-semibold">{e.title}</p>
                  <p className="text-sm text-muted">{formatDateRange(e.starts_at, e.ends_at)} · {e.venue}</p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}
