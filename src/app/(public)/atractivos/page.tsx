import type { Metadata } from 'next'
import Link from 'next/link'
import Map from '@/components/map/Map'
import { PlaceCard } from '@/components/PlaceCard'
import { listAttractions, listCategories } from '@/lib/public-data'

export const metadata: Metadata = {
  title: 'Qué visitar — Atractivos turísticos',
  description: 'Atractivos históricos, arqueológicos, religiosos, naturales y artesanales de Ayacucho.',
  alternates: { canonical: '/atractivos' },
}

export default async function AttractionsPage({ searchParams }: PageProps<'/atractivos'>) {
  const sp = await searchParams
  const q = typeof sp.q === 'string' ? sp.q : ''
  const category = typeof sp.categoria === 'string' ? sp.categoria : ''
  const sort = typeof sp.orden === 'string' ? sp.orden : 'nombre'
  const view = sp.vista === 'mapa' ? 'mapa' : 'lista'

  const [items, categories] = await Promise.all([listAttractions({ q, category, sort }), listCategories()])
  const params = (v: string) => {
    const u = new URLSearchParams()
    if (q) u.set('q', q)
    if (category) u.set('categoria', category)
    if (sort !== 'nombre') u.set('orden', sort)
    if (v === 'mapa') u.set('vista', 'mapa')
    return '?' + u.toString()
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-bold">Qué visitar</h1>
      <form className="mt-6 grid gap-3 rounded-xl border border-line bg-white p-4 sm:grid-cols-[1fr_200px_180px_auto]" role="search">
        <label className="sr-only" htmlFor="q">Buscar</label>
        <input id="q" name="q" defaultValue={q} placeholder="Buscar atractivo…" className="field" />
        <label className="sr-only" htmlFor="categoria">Categoría</label>
        <select id="categoria" name="categoria" defaultValue={category} className="field">
          <option value="">Todas las categorías</option>
          {categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
        </select>
        <label className="sr-only" htmlFor="orden">Ordenar</label>
        <select id="orden" name="orden" defaultValue={sort} className="field">
          <option value="nombre">Orden: nombre</option>
          <option value="recientes">Orden: más recientes</option>
        </select>
        {view === 'mapa' && <input type="hidden" name="vista" value="mapa" />}
        <button className="btn-primary">Filtrar</button>
      </form>

      <div className="mt-4 flex items-center justify-between text-sm">
        <p className="text-muted">{items.length} resultado(s)</p>
        <div className="flex gap-2" role="group" aria-label="Vista">
          <Link href={params('lista')} aria-current={view === 'lista'} className={view === 'lista' ? 'btn-primary' : 'btn-secondary'}>Lista</Link>
          <Link href={params('mapa')} aria-current={view === 'mapa'} className={view === 'mapa' ? 'btn-primary' : 'btn-secondary'}>Mapa</Link>
        </div>
      </div>

      {view === 'mapa' ? (
        <div className="mt-4">
          <Map points={items.map((a) => ({ id: a.id, lat: a.latitude, lng: a.longitude, title: a.name, subtitle: a.categories?.name, href: `/atractivos/${a.slug}`, layer: 'ATRACTIVO' }))} height={520} />
        </div>
      ) : (
        <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((a) => (
            <PlaceCard key={a.id} href={`/atractivos/${a.slug}`} title={a.name} subtitle={a.district} text={a.summary}
              image={a.cover_image_url} badge={a.categories?.name} />
          ))}
        </div>
      )}
    </div>
  )
}
