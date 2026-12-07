import type { Metadata } from 'next'
import Link from 'next/link'
import Map from '@/components/map/Map'
import { PlaceCard } from '@/components/PlaceCard'
import { PROVIDER_TYPES } from '@/lib/domain'
import { fotoDemoLocal } from '@/lib/demo-fotos'
import { listProviders, providerLayer } from '@/lib/public-data'

export const metadata: Metadata = {
  title: 'Prestadores turísticos — Dónde dormir, comer y más',
  description: 'Alojamientos, restaurantes, agencias, guías, transporte y artesanos registrados.',
  alternates: { canonical: '/prestadores' },
}

const GROUPS: Record<string, { label: string; types: string[] }> = {
  alojamiento: { label: 'Dónde dormir', types: ['HOTEL', 'HOSTAL', 'ALOJAMIENTO'] },
  restaurante: { label: 'Dónde comer', types: ['RESTAURANTE'] },
  agencia: { label: 'Agencias y operadores', types: ['AGENCIA', 'OPERADOR'] },
  guia: { label: 'Guías', types: ['GUIA'] },
  transporte: { label: 'Transporte', types: ['TRANSPORTE'] },
  artesania: { label: 'Artesanía', types: ['ARTESANO'] },
  otros: { label: 'Otros servicios', types: ['CENTRO_RECREATIVO', 'OTRO'] },
}

const PRICE = ['', 'S/', 'S/ S/', 'S/ S/ S/', 'S/ S/ S/ S/']

/** Imágenes ilustrativas (IA, Stitch) o ilustraciones del proyecto: no muestran a ningún establecimiento. */
const ILUSTRACION: Record<string, string> = {
  HOTEL: '/images/ia-stitch/hotel-patio.webp',
  HOSTAL: '/images/ia-stitch/hotel-habitacion.webp',
  ALOJAMIENTO: '/images/ia-stitch/ecolodge-quinua.webp',
  RESTAURANTE: '/images/ilustraciones/restaurante.svg',
}

export default async function ProvidersPage({ searchParams }: PageProps<'/prestadores'>) {
  const sp = await searchParams
  const tipo = typeof sp.tipo === 'string' && GROUPS[sp.tipo] ? sp.tipo : ''
  const q = typeof sp.q === 'string' ? sp.q : ''
  const sort = typeof sp.orden === 'string' ? sp.orden : 'nombre'
  const view = sp.vista === 'mapa' ? 'mapa' : 'lista'
  const items = await listProviders({ types: tipo ? GROUPS[tipo].types : undefined, q, sort })

  const link = (patch: Record<string, string>) => {
    const u = new URLSearchParams({ ...(tipo && { tipo }), ...(q && { q }), ...(sort !== 'nombre' && { orden: sort }), ...(view === 'mapa' && { vista: 'mapa' }), ...patch })
    for (const [k, v] of [...u.entries()]) if (!v) u.delete(k)
    return '?' + u.toString()
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-bold">{tipo ? GROUPS[tipo].label : 'Prestadores turísticos'}</h1>
      <nav aria-label="Tipo de prestador" className="mt-4 flex flex-wrap gap-2 text-sm">
        <Link href={link({ tipo: '' })} className={!tipo ? 'btn-primary' : 'btn-secondary'}>Todos</Link>
        {Object.entries(GROUPS).map(([key, g]) => (
          <Link key={key} href={link({ tipo: key })} className={tipo === key ? 'btn-primary' : 'btn-secondary'}>{g.label}</Link>
        ))}
      </nav>
      <form className="mt-4 grid gap-3 rounded-xl border border-line bg-white p-4 sm:grid-cols-[1fr_200px_auto]" role="search">
        {tipo && <input type="hidden" name="tipo" value={tipo} />}
        {view === 'mapa' && <input type="hidden" name="vista" value="mapa" />}
        <label className="sr-only" htmlFor="q">Buscar</label>
        <input id="q" name="q" defaultValue={q} placeholder="Buscar por nombre…" className="field" />
        <label className="sr-only" htmlFor="orden">Ordenar</label>
        <select id="orden" name="orden" defaultValue={sort} className="field">
          <option value="nombre">Orden: nombre</option>
          <option value="precio">Orden: precio (menor a mayor)</option>
        </select>
        <button className="btn-primary">Buscar</button>
      </form>
      <div className="mt-4 flex items-center justify-between text-sm">
        <p className="text-muted">{items.length} resultado(s)</p>
        <div className="flex gap-2">
          <Link href={link({ vista: '' })} className={view === 'lista' ? 'btn-primary' : 'btn-secondary'}>Lista</Link>
          <Link href={link({ vista: 'mapa' })} className={view === 'mapa' ? 'btn-primary' : 'btn-secondary'}>Mapa</Link>
        </div>
      </div>
      {view === 'mapa' ? (
        <div className="mt-4">
          <Map height={520} points={items.filter((p) => p.latitude != null).map((p) => ({
            id: p.id, lat: p.latitude!, lng: p.longitude!, title: p.trade_name,
            subtitle: PROVIDER_TYPES[p.type as keyof typeof PROVIDER_TYPES], href: `/prestadores/${p.slug}`, layer: providerLayer(p.type),
          }))} />
        </div>
      ) : (
        <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((p) => (
            <PlaceCard key={p.id} href={`/prestadores/${p.slug}`} title={p.trade_name}
              subtitle={`${PROVIDER_TYPES[p.type as keyof typeof PROVIDER_TYPES]}${p.price_range ? ' · ' + PRICE[p.price_range] : ''}`}
              text={p.description} image={fotoDemoLocal(p.slug) ?? p.cover_image_url ?? ILUSTRACION[p.type] ?? null}
              imageNote={!fotoDemoLocal(p.slug) && !p.cover_image_url && ILUSTRACION[p.type]?.endsWith('.webp') ? 'Imagen ilustrativa (IA)' : null}
              badge={PROVIDER_TYPES[p.type as keyof typeof PROVIDER_TYPES]} />
          ))}
        </div>
      )}
    </div>
  )
}
