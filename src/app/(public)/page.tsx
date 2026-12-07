import Image from 'next/image'
import Link from 'next/link'
import { HeroSlideshow } from '@/components/HeroSlideshow'
import { EVENT_CATEGORIES } from '@/lib/domain'
import { distanceMeters, formatDistance } from '@/lib/geo'
import { listAttractions, listEvents, listProviders, resumenVisitantes } from '@/lib/public-data'

export const revalidate = 300

const PLAZA_MAYOR = { lat: -13.1631, lng: -74.2236 }

const EXPERIENCIAS = [
  { grupo: 'historia', titulo: 'Historia y arqueología', texto: 'Wari, Vilcashuamán y el santuario de la Pampa de Ayacucho.', img: '/images/atractivos/wari-vegachayoq-moqo.jpg', credito: 'Foto: Wikimedia Commons' },
  { grupo: 'fe-artesania', titulo: 'Fe y arte religioso', texto: 'Catedral, templos coloniales y la devoción de Semana Santa.', img: '/images/ia-stitch/iglesia-interior.webp', credito: 'Imagen ilustrativa generada con IA (Google Stitch)' },
  { grupo: 'naturaleza', titulo: 'Naturaleza y paisajes', texto: 'Las pozas turquesas de Millpu, cañones y reservas andinas.', img: '/images/ia-stitch/millpu.webp', credito: 'Imagen ilustrativa generada con IA (Google Stitch)' },
  { grupo: 'fe-artesania', titulo: 'Artesanía y tradición', texto: 'Retablos, tejidos y talleres del barrio de Santa Ana.', img: '/images/ia-stitch/taller-santa-ana.webp', credito: 'Imagen ilustrativa generada con IA (Google Stitch)' },
]

const GALERIA_LIBRE = [
  { src: '/images/ayacucho-libre/convento.webp', alt: 'Convento en Ayacucho', credito: 'Foto: Ricardo Elías (Flickr), CC BY 2.0', w: 1920, h: 1440 },
  { src: '/images/ayacucho-libre/el-nazareno-huamanga.webp', alt: 'El Nazareno, patrono de Huamanga', credito: 'Foto: Ilawa13, CC BY-SA 4.0', w: 1277, h: 1185 },
  { src: '/images/ayacucho-libre/plaza-san-juan-de-toros.webp', alt: 'Plaza San Juan de Toros', credito: 'Dominio público (Wikimedia Commons)', w: 1023, h: 736 },
  { src: '/images/ayacucho-libre/plazuela-santa-clara.webp', alt: 'Plazuela de Santa Clara', credito: 'Dominio público (Wikimedia Commons)', w: 1023, h: 559 },
]

/** Imágenes ilustrativas generadas con IA en Stitch: no muestran al establecimiento. */
const ILUSTRACION: Record<string, string> = {
  HOTEL: '/images/ia-stitch/hotel-patio.webp',
  HOSTAL: '/images/ia-stitch/hotel-habitacion.webp',
  ALOJAMIENTO: '/images/ia-stitch/ecolodge-quinua.webp',
}

const estrellas = (descripcion: string | null) => Number(descripcion?.match(/\((\d) Estrella/)?.[1] ?? 0)
const MES = (iso: string) => new Date(iso).toLocaleDateString('es-PE', { month: 'short', timeZone: 'America/Lima' }).replace('.', '')
const DIA = (iso: string) => new Date(iso).toLocaleDateString('es-PE', { day: 'numeric', timeZone: 'America/Lima' })

function Encabezado({ etiqueta, titulo, texto, enlace }: { etiqueta: string; titulo: string; texto?: string; enlace?: { href: string; texto: string } }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-widest text-brand-600">{etiqueta}</p>
        <h2 className="mt-2 font-display text-3xl font-semibold sm:text-4xl">{titulo}</h2>
        {texto && <p className="mt-2 text-muted">{texto}</p>}
      </div>
      {enlace && <Link href={enlace.href} className="text-sm font-semibold text-brand-600 hover:underline">{enlace.texto} →</Link>}
    </div>
  )
}

export default async function HomePage() {
  const [attractions, events, visitantes, hospedajes] = await Promise.all([
    listAttractions({ sort: 'recientes' }),
    listEvents({ upcomingOnly: true }),
    resumenVisitantes(),
    listProviders({ types: ['HOTEL', 'HOSTAL', 'ALOJAMIENTO'] }),
  ])
  const slides = attractions
    .filter((a) => a.cover_image_url)
    .slice(0, 5)
    .map((a) => ({ src: a.cover_image_url!, alt: `Fotografía de ${a.name}` }))
  const destacados = attractions.filter((a) => a.cover_image_url).slice(0, 3)
  const hoteles = [...hospedajes]
    .sort((a, b) => estrellas(b.description) - estrellas(a.description) || a.trade_name.localeCompare(b.trade_name, 'es'))
    .slice(0, 3)

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-stone-950 text-white">
        {slides.length > 0 && <HeroSlideshow slides={slides} />}
        <div className="relative mx-auto flex min-h-[78vh] max-w-6xl flex-col items-center justify-center px-4 py-24 text-center">
          <p className="rounded-full border border-white/40 bg-black/20 px-4 py-1 text-xs font-semibold uppercase tracking-widest">Región Ayacucho · Perú</p>
          <h1 className="mt-6 max-w-4xl font-display text-4xl font-semibold leading-tight sm:text-6xl">Historia viva, arte popular y paisajes andinos</h1>
          <p className="mt-5 max-w-2xl text-lg text-white/90">
            Una de las regiones con mayor tradición artesanal del Perú: santuarios milenarios, iglesias coloniales y valles de altura en el corazón de los Andes.
          </p>
          <form action="/atractivos" className="mt-8 flex w-full max-w-2xl overflow-hidden rounded-xl bg-white shadow-xl">
            <label htmlFor="buscar-portada" className="sr-only">¿Qué quieres descubrir en Ayacucho?</label>
            <input id="buscar-portada" name="q" placeholder="¿Qué quieres descubrir en Ayacucho?" className="flex-1 px-5 py-4 text-ink outline-none" />
            <button className="bg-brand-500 px-6 font-semibold text-white hover:bg-brand-600">Buscar</button>
          </form>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/atractivos" className="btn bg-brand-500 text-white hover:bg-brand-600">Qué visitar</Link>
            <Link href="/mapa" className="btn bg-white text-ink hover:bg-brand-50">Ver mapa</Link>
            <Link href="/planificador" className="btn border border-white/70 text-white hover:bg-white/10">Planificar viaje</Link>
          </div>
        </div>
        <p className="absolute bottom-14 left-4 text-xs text-white/70">Fotos: Wikimedia Commons, licencias Creative Commons (crédito en cada atractivo)</p>
      </section>

      {/* Cifras oficiales */}
      <section className="mx-auto -mt-10 max-w-6xl px-4">
        <dl className="relative grid gap-4 sm:grid-cols-3">
          {[
            { valor: visitantes?.total, etiqueta: `visitantes registrados en ${visitantes?.anio ?? ''}`, color: 'bg-brand-50 text-brand-600', icono: 'M16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm-8 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm0 2c-2.7 0-8 1.3-8 4v2h10v-2c0-1 .4-1.9 1-2.6A13 13 0 0 0 8 13Zm8 0c-.4 0-.9 0-1.4.1 1.4 1 2.4 2.3 2.4 3.9v2h7v-2c0-2.7-5.3-4-8-4Z' },
            { valor: attractions.length, etiqueta: 'atractivos con ficha verificada', color: 'bg-green-50 text-andes-700', icono: 'M12 2 2 7v2h20V7L12 2ZM4 11v7h3v-7H4Zm6.5 0v7h3v-7h-3Zm6.5 0v7h3v-7h-3ZM2 20v2h20v-2H2Z' },
            { valor: hospedajes.length, etiqueta: 'hospedajes del registro MINCETUR', color: 'bg-amber-50 text-amber-700', icono: 'M3 6v13h2v-3h14v3h2v-7a4 4 0 0 0-4-4h-7v6H5V6H3Zm4.5 1A2.5 2.5 0 1 0 7.5 12 2.5 2.5 0 0 0 7.5 7Z' },
          ].map((c) => (
            <div key={c.etiqueta} className="flex items-center gap-4 rounded-2xl border border-line bg-white p-5 shadow-sm">
              <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${c.color}`} aria-hidden>
                <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor"><path d={c.icono} /></svg>
              </span>
              <div>
                <dd className="font-display text-3xl font-semibold">{c.valor != null ? c.valor.toLocaleString('es-PE') : '—'}</dd>
                <dt className="text-sm text-muted">{c.etiqueta}</dt>
              </div>
            </div>
          ))}
        </dl>
        <p className="mt-2 text-right text-xs text-muted">Fuente: DIRCETUR Ayacucho y MINCETUR</p>
      </section>

      {/* Experiencias */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <Encabezado etiqueta="Experiencias auténticas" titulo="¿Qué te gustaría vivir?" texto="Explora Ayacucho según tus intereses: desde complejos arqueológicos hasta talleres familiares de arte popular." />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {EXPERIENCIAS.map((e) => (
            <Link key={e.titulo} href={`/atractivos?grupo=${e.grupo}`} className="group overflow-hidden rounded-2xl border border-line bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
              <div className="relative h-44 overflow-hidden">
                {e.img.endsWith('.svg') ? (
                  // eslint-disable-next-line @next/next/no-img-element -- ilustración SVG local
                  <img src={e.img} alt="" className="h-full w-full object-cover" />
                ) : (
                  <Image src={e.img} alt="" fill sizes="(max-width: 640px) 100vw, 25vw" className="object-cover transition duration-500 group-hover:scale-105" />
                )}
              </div>
              <div className="p-5">
                <h3 className="font-display text-xl font-semibold">{e.titulo}</h3>
                <p className="mt-1 text-sm text-muted">{e.texto}</p>
                <p className="mt-3 text-sm font-semibold text-brand-600">Explorar →</p>
                <p className="mt-2 text-[11px] text-muted">{e.credito}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Atractivos destacados */}
      <section className="bg-crema py-16">
        <div className="mx-auto max-w-6xl px-4">
          <Encabezado etiqueta="Imperdibles de la región" titulo="Atractivos destacados" enlace={{ href: '/atractivos', texto: 'Ver todos los atractivos' }} />
          <div className="grid gap-6 md:grid-cols-3">
            {destacados.map((a) => (
              <article key={a.id} className="flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
                <Link href={`/atractivos/${a.slug}`} className="relative block h-52 overflow-hidden">
                  <Image src={a.cover_image_url!} alt={`Fotografía de ${a.name}`} fill sizes="(max-width: 768px) 100vw, 33vw" className="object-cover transition duration-500 hover:scale-105" />
                </Link>
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="rounded-full bg-brand-50 px-2.5 py-0.5 font-semibold text-brand-700">{a.categories?.name}</span>
                    <span className="text-muted">{a.district}</span>
                  </div>
                  <h3 className="mt-3 font-display text-xl font-semibold"><Link href={`/atractivos/${a.slug}`} className="hover:text-brand-600">{a.name}</Link></h3>
                  {a.summary && <p className="mt-2 line-clamp-3 text-sm text-muted">{a.summary}</p>}
                  <div className="mt-auto flex items-center justify-between border-t border-line pt-4 text-xs">
                    <span className="text-muted">{formatDistance(distanceMeters(PLAZA_MAYOR, { lat: a.latitude, lng: a.longitude }))} desde la Plaza Mayor</span>
                    <a href={`https://www.google.com/maps/dir/?api=1&destination=${a.latitude},${a.longitude}`} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-600 hover:underline">
                      Cómo llegar ↗
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Dónde dormir */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <Encabezado etiqueta="Hospitalidad certificada" titulo="Dónde dormir" texto="Establecimientos inscritos en el Directorio Nacional de Prestadores Calificados del MINCETUR." enlace={{ href: '/prestadores?tipo=alojamiento', texto: `Ver los ${hospedajes.length} hospedajes` }} />
        <div className="grid gap-6 md:grid-cols-3">
          {hoteles.map((h) => (
            <article key={h.id} className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
              <div className="relative aspect-[8/5] overflow-hidden bg-crema">
                {h.cover_image_url ? (
                  <Image src={h.cover_image_url} alt={`Fotografía de ${h.trade_name}`} fill sizes="(max-width: 768px) 100vw, 33vw" className="object-cover" />
                ) : (
                  <>
                    <Image src={ILUSTRACION[h.type] ?? ILUSTRACION.HOTEL} alt="" fill sizes="(max-width: 768px) 100vw, 33vw" className="object-cover" />
                    <span className="absolute bottom-2 left-2 rounded bg-black/60 px-2 py-0.5 text-[11px] text-white">Imagen ilustrativa (IA)</span>
                  </>
                )}
              </div>
              <div className="p-5">
                <p className="text-amber-500" aria-label={estrellas(h.description) ? `${estrellas(h.description)} estrellas` : 'Sin categoría'}>
                  {'★'.repeat(estrellas(h.description)) || <span className="text-xs text-muted">Sin categoría</span>}
                </p>
                <h3 className="mt-1 font-display text-xl font-semibold">{h.trade_name}</h3>
                <p className="text-sm text-muted">{h.district}</p>
                <p className="mt-2 inline-block rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-semibold text-andes-700">Registrado en MINCETUR</p>
                <Link href={`/prestadores/${h.slug}`} className="btn btn-secondary mt-4 w-full">Ver ficha</Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Próximos eventos */}
      <section className="bg-crema py-16">
        <div className="mx-auto max-w-6xl px-4">
          <Encabezado etiqueta="Calendario cultural" titulo="Próximos eventos" enlace={{ href: '/eventos', texto: 'Ver calendario completo' }} />
          {events.length === 0 ? (
            <p className="text-muted">No hay eventos próximos publicados.</p>
          ) : (
            <ul className="space-y-4">
              {events.slice(0, 3).map((e) => (
                <li key={e.id}>
                  <Link href={`/eventos/${e.slug}`} className="flex items-center gap-5 rounded-2xl border border-line bg-white p-4 shadow-sm transition hover:shadow-md">
                    <span className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-xl bg-brand-500 text-white">
                      <span className="text-xs uppercase">{MES(e.starts_at)}</span>
                      <span className="font-display text-2xl font-semibold leading-none">{DIA(e.starts_at)}</span>
                    </span>
                    <span className="flex-1">
                      <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800">{EVENT_CATEGORIES[e.category as keyof typeof EVENT_CATEGORIES]}</span>
                      <span className="mt-1 block font-display text-lg font-semibold">{e.title}</span>
                      {e.venue && <span className="block text-sm text-muted">{e.venue}</span>}
                    </span>
                    <span className="hidden text-sm font-semibold text-brand-600 sm:inline">Detalles →</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Galería con créditos */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <Encabezado etiqueta="Fotografías con licencia libre" titulo="Ayacucho en imágenes" />
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {GALERIA_LIBRE.map((f) => (
            <li key={f.src} className="overflow-hidden rounded-2xl border border-line bg-white">
              <Image src={f.src} alt={f.alt} width={f.w} height={f.h} className="h-48 w-full object-cover" />
              <p className="p-3 text-xs text-muted">{f.alt}. {f.credito}</p>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
