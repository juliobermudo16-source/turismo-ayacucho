import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { JsonLd } from '@/components/JsonLd'
import Map from '@/components/map/Map'
import { EVENT_CATEGORIES } from '@/lib/domain'
import { createPublicClient } from '@/lib/supabase/server'
import { enlaceGoogleCalendar } from '@/lib/calendario'
import { formatDateRange, getEvent } from '@/lib/public-data'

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

export default async function EventPage({ params }: PageProps<'/eventos/[slug]'>) {
  const e = await getEvent((await params).slug)
  if (!e) notFound()

  return (
    <article className="mx-auto max-w-4xl px-4 py-10">
      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'Event', name: e.title, description: e.description,
        startDate: e.starts_at, endDate: e.ends_at ?? undefined, image: e.cover_image_url ?? undefined,
        eventStatus: e.status === 'CANCELADO' ? 'https://schema.org/EventCancelled' : 'https://schema.org/EventScheduled',
        location: { '@type': 'Place', name: e.venue, address: { '@type': 'PostalAddress', addressRegion: 'Ayacucho', addressCountry: 'PE' } },
        organizer: e.organizer ? { '@type': 'Organization', name: e.organizer } : undefined,
      }} />
      <nav className="text-sm text-muted"><Link href="/eventos" className="hover:underline">Eventos</Link> / {EVENT_CATEGORIES[e.category as keyof typeof EVENT_CATEGORIES]}</nav>
      <h1 className="mt-2 text-4xl font-bold">{e.title}</h1>
      <p className="mt-2 text-muted">{formatDateRange(e.starts_at, e.ends_at)}</p>
      <p className="text-muted">{e.venue}{e.organizer && ` · Organiza: ${e.organizer}`}</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <a href={enlaceGoogleCalendar(e)} target="_blank" rel="noopener noreferrer" className="btn-primary">Agregar a Google Calendar</a>
        <a href={`/eventos/${e.slug}/ics`} className="btn-secondary">Descargar .ics (Apple, Outlook, Android)</a>
      </div>
      {e.cover_image_url && (
        <div className="relative mt-6 aspect-[16/9] overflow-hidden rounded-xl">
          <Image src={e.cover_image_url} alt={e.title} fill sizes="(max-width: 896px) 100vw, 896px" className="object-cover" />
        </div>
      )}
      {e.description && <p className="mt-6 whitespace-pre-line">{e.description}</p>}
      {e.program && (
        <>
          <h2 className="mt-8 text-xl font-bold">Programa</h2>
          <p className="mt-2 whitespace-pre-line rounded-lg border border-line bg-white p-4 text-sm">{e.program}</p>
        </>
      )}
      {e.latitude != null && e.longitude != null && (
        <div className="mt-8">
          <Map height={300} points={[{ id: e.id, lat: e.latitude, lng: e.longitude, title: e.title, subtitle: e.venue ?? undefined, layer: 'EVENTO' }]} />
        </div>
      )}
    </article>
  )
}
