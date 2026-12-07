import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { JsonLd } from '@/components/JsonLd'
import Map from '@/components/map/Map'
import { MapLinks } from '@/components/MapLinks'
import { PROVIDER_TYPES } from '@/lib/domain'
import { createPublicClient } from '@/lib/supabase/server'
import { fotoDemoLocal } from '@/lib/demo-fotos'
import { getProvider, providerLayer } from '@/lib/public-data'

export const revalidate = 300

export async function generateStaticParams() {
  const { data } = await createPublicClient().from('providers').select('slug').eq('status', 'ACTIVO').is('deleted_at', null)
  return (data ?? []).map((p) => ({ slug: p.slug }))
}

export async function generateMetadata({ params }: PageProps<'/prestadores/[slug]'>): Promise<Metadata> {
  const p = await getProvider((await params).slug)
  if (!p) return {}
  return { title: p.trade_name, description: p.description ?? undefined, alternates: { canonical: `/prestadores/${p.slug}` } }
}

const SCHEMA_TYPE: Record<string, string> = { HOTEL: 'Hotel', HOSTAL: 'Hostel', ALOJAMIENTO: 'LodgingBusiness', RESTAURANTE: 'Restaurant', AGENCIA: 'TravelAgency' }

export default async function ProviderPage({ params }: PageProps<'/prestadores/[slug]'>) {
  const p = await getProvider((await params).slug)
  if (!p) notFound()
  const typeLabel = PROVIDER_TYPES[p.type as keyof typeof PROVIDER_TYPES]
  const links = [
    ['Sitio web', p.website],
    ['Facebook', p.facebook],
    ['Instagram', p.instagram],
  ].filter(([, v]) => v) as [string, string][]

  return (
    <article className="mx-auto max-w-4xl px-4 py-10">
      <JsonLd data={{
        '@context': 'https://schema.org', '@type': SCHEMA_TYPE[p.type] ?? 'LocalBusiness', name: p.trade_name,
        description: p.description, telephone: p.phone ?? undefined, url: p.website ?? undefined,
        address: { '@type': 'PostalAddress', streetAddress: p.address, addressLocality: p.district, addressCountry: 'PE' },
        ...(p.latitude != null && { geo: { '@type': 'GeoCoordinates', latitude: p.latitude, longitude: p.longitude } }),
      }} />
      <nav className="text-sm text-muted"><Link href="/prestadores" className="hover:underline">Prestadores</Link> / {typeLabel}</nav>
      <h1 className="mt-2 text-4xl font-bold">{p.trade_name}</h1>
      <p className="mt-1 text-muted">{typeLabel} · {p.district}</p>
      {(fotoDemoLocal(p.slug) ?? p.cover_image_url) && (
        <div className="relative mt-6 aspect-[16/9] overflow-hidden rounded-xl">
          <Image src={(fotoDemoLocal(p.slug) ?? p.cover_image_url)!} alt={p.trade_name} fill sizes="(max-width: 896px) 100vw, 896px" className="object-cover" />
          {fotoDemoLocal(p.slug) && (
            <span className="absolute bottom-2 right-2 rounded bg-black/60 px-2 py-0.5 text-xs text-white">Foto del establecimiento · demostración local</span>
          )}
        </div>
      )}
      {p.description && <p className="mt-6 whitespace-pre-line">{p.description}</p>}
      <dl className="mt-6 grid gap-4 sm:grid-cols-2">
        {[['Dirección', p.address], ['Teléfono', p.phone], ['Correo', p.email], ['Servicios', p.services]].map(([k, v]) => (
          <div key={k} className="rounded-lg border border-line bg-white p-4">
            <dt className="text-sm font-semibold text-andes-700">{k}</dt>
            <dd className="mt-1 whitespace-pre-line text-sm">{v || 'No registrado'}</dd>
          </div>
        ))}
      </dl>
      {links.length > 0 && (
        <p className="mt-4 flex flex-wrap gap-4 text-sm">
          {links.map(([label, href]) => <a key={label} href={href} target="_blank" rel="noopener noreferrer" className="text-brand-600 underline">{label}</a>)}
        </p>
      )}
      {p.latitude != null && p.longitude != null && (
        <div className="mt-8">
          <Map height={320} points={[{ id: p.id, lat: p.latitude, lng: p.longitude, title: p.trade_name, layer: providerLayer(p.type) }]} />
          <MapLinks lat={p.latitude} lng={p.longitude} />
        </div>
      )}
    </article>
  )
}
