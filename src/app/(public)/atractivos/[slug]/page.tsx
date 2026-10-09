import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { JsonLd } from '@/components/JsonLd'
import { MapLinks } from '@/components/MapLinks'
import Map from '@/components/map/Map'
import { createPublicClient } from '@/lib/supabase/server'
import { getAttraction } from '@/lib/public-data'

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

const FIELDS: [string, string][] = [
  ['how_to_get_there', 'Cómo llegar'],
  ['history', 'Historia y cultura'],
  ['schedule', 'Horarios'],
  ['prices', 'Precios'],
  ['services', 'Servicios'],
  ['accessibility', 'Accesibilidad'],
  ['contact', 'Contacto'],
]

export default async function AttractionPage({ params }: PageProps<'/atractivos/[slug]'>) {
  const a = await getAttraction((await params).slug)
  if (!a) notFound()
  const video = youtubeEmbed(a.video_url)
  const record = a as unknown as Record<string, string | null>

  return (
    <article className="mx-auto max-w-4xl px-4 py-10">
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
      <nav aria-label="Ruta de navegación" className="text-sm text-muted">
        <Link href="/atractivos" className="hover:underline">Qué visitar</Link> / {a.categories?.name}
      </nav>
      <h1 className="mt-2 text-4xl font-bold">{a.name}</h1>
      <p className="mt-1 text-muted">
        {a.district}
        {a.difficulty && ` · Dificultad ${a.difficulty.toLowerCase()}`}
        {a.conservation && ` · Conservación ${a.conservation.toLowerCase().replace('_', ' ')}`}
      </p>

      {a.cover_image_url && (
        <div className="relative mt-6 aspect-[16/9] overflow-hidden rounded-xl">
          <Image src={a.cover_image_url} alt={a.name} fill priority sizes="(max-width: 896px) 100vw, 896px" className="object-cover" />
        </div>
      )}
      {a.cover_credit && <p className="mt-1 text-xs text-muted">{a.cover_credit}</p>}

      {a.summary && <p className="mt-6 text-lg">{a.summary}</p>}
      {a.description && <p className="mt-4 whitespace-pre-line">{a.description}</p>}

      <dl className="mt-8 grid gap-6 sm:grid-cols-2">
        {FIELDS.map(([key, label]) => (
          <div key={key} className="rounded-lg border border-line bg-white p-4">
            <dt className="text-sm font-semibold text-andes-700">{label}</dt>
            <dd className="mt-1 whitespace-pre-line text-sm">{record[key] ?? 'Información no disponible por el momento.'}</dd>
          </div>
        ))}
      </dl>

      {video && (
        <div className="mt-8 aspect-video overflow-hidden rounded-xl">
          <iframe src={video} title={`Video de ${a.name}`} className="h-full w-full" allowFullScreen loading="lazy" />
        </div>
      )}

      <h2 className="mt-10 text-xl font-bold">Ubicación</h2>
      <div className="mt-3">
        <Map points={[{ id: a.id, lat: a.latitude, lng: a.longitude, title: a.name, layer: 'ATRACTIVO' }]} height={320} />
      </div>
      <MapLinks lat={a.latitude} lng={a.longitude} />
      <p className="mt-2 text-sm text-muted">
        Coordenadas: {a.latitude.toFixed(5)}, {a.longitude.toFixed(5)} ·{' '}
        <Link href={`/mapa?lat=${a.latitude}&lng=${a.longitude}`} className="underline">¿Qué hay cerca?</Link>
      </p>
    </article>
  )
}
