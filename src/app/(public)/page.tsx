import Image from 'next/image'
import Link from 'next/link'
import { HeroSlideshow } from '@/components/HeroSlideshow'
import { PlaceCard } from '@/components/PlaceCard'
import { EVENT_CATEGORIES } from '@/lib/domain'
import { formatDateRange, listAttractions, listEvents, resumenVisitantes } from '@/lib/public-data'

export const revalidate = 300

const GALERIA_LIBRE = [
  { src: '/images/ayacucho-libre/catedral-ayacucho-flickr.webp', alt: 'Catedral de Ayacucho', credito: 'Foto: EduardoZambrano (Flickr), CC BY-SA 2.0', w: 1920, h: 988 },
  { src: '/images/ayacucho-libre/convento.webp', alt: 'Convento en Ayacucho', credito: 'Foto: Ricardo Elías (Flickr), CC BY 2.0', w: 1920, h: 1440 },
  { src: '/images/ayacucho-libre/el-nazareno-huamanga.webp', alt: 'El Nazareno, patrono de Huamanga', credito: 'Foto: Ilawa13, CC BY-SA 4.0', w: 1277, h: 1185 },
  { src: '/images/ayacucho-libre/plaza-san-juan-de-toros.webp', alt: 'Plaza San Juan de Toros', credito: 'Foto de dominio público (Wikimedia Commons)', w: 1023, h: 736 },
  { src: '/images/ayacucho-libre/plazuela-santa-clara.webp', alt: 'Plazuela de Santa Clara', credito: 'Foto de dominio público (Wikimedia Commons)', w: 1023, h: 559 },
]


export default async function HomePage() {
  const [attractions, events, visitantes] = await Promise.all([
    listAttractions({ sort: 'recientes' }),
    listEvents({ upcomingOnly: true }),
    resumenVisitantes(),
  ])
  const slides = attractions
    .filter((a) => a.cover_image_url)
    .slice(0, 5)
    .map((a) => ({ src: a.cover_image_url!, alt: `Fotografía de ${a.name}` }))

  return (
    <>
      <section className="relative overflow-hidden bg-stone-950 text-white">
        {slides.length > 0 && <HeroSlideshow slides={slides} />}
        <div className="relative mx-auto max-w-6xl px-4 py-20 sm:py-32">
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
          <p className="mt-10 text-xs text-white/70">Fotos de Wikimedia Commons con licencia Creative Commons; crédito en cada atractivo.</p>
        </div>
      </section>

      {visitantes && (
        <section className="border-b border-line bg-white">
          <dl className="mx-auto grid max-w-6xl gap-6 px-4 py-8 text-center sm:grid-cols-3">
            <div>
              <dt className="text-sm text-muted">Visitantes registrados en {visitantes.anio}</dt>
              <dd className="text-3xl font-bold text-brand-700">{visitantes.total.toLocaleString('es-PE')}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Recursos con registro</dt>
              <dd className="text-3xl font-bold text-brand-700">{visitantes.recursos}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Meses con datos oficiales</dt>
              <dd className="text-3xl font-bold text-brand-700">{visitantes.meses}</dd>
            </div>
          </dl>
          <p className="pb-6 text-center text-xs text-muted">Fuente: DIRCETUR Ayacucho y MINCETUR. Cifras del registro del año en curso.</p>
        </section>
      )}

      <section className="mx-auto max-w-6xl px-4 pt-12">
        <h2 className="text-2xl font-bold">¿Qué te gustaría vivir?</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ['Historia y arqueología', 'Wari, Vilcashuamán y la Pampa de la Batalla de Ayacucho.'],
            ['Fe y arte religioso', 'Catedral, iglesias coloniales y retablos ayacuchanos.'],
            ['Naturaleza y paisajes', 'Cañones, formaciones rocosas y reservas andinas.'],
            ['Artesanía y tradición', 'Talleres textiles y el barrio de Santa Ana.'],
          ].map(([titulo, texto]) => (
            <Link key={titulo} href="/atractivos" className="block rounded-xl border border-line border-t-4 border-t-brand-500 bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-md">
              <p className="font-semibold">{titulo}</p>
              <p className="mt-1 text-sm text-muted">{texto}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="text-2xl font-bold">Ayacucho en imágenes</h2>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {GALERIA_LIBRE.map((f) => (
            <li key={f.src} className="overflow-hidden rounded-xl border border-line bg-white">
              <Image src={f.src} alt={f.alt} width={f.w} height={f.h} className="h-56 w-full object-cover" />
              <p className="p-3 text-xs text-muted">{f.alt}. {f.credito}</p>
            </li>
          ))}
        </ul>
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
                <Link href={`/eventos/${e.slug}`} className="block rounded-xl border border-line border-l-4 border-l-inca-oro bg-white p-4 transition hover:-translate-y-0.5 hover:shadow-md">
                  <span className="inline-block rounded-full bg-andes-600 px-2.5 py-0.5 text-xs font-semibold text-white">{EVENT_CATEGORIES[e.category as keyof typeof EVENT_CATEGORIES]}</span>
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
