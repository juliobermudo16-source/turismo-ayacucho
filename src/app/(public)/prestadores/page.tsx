import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import Map from '@/components/map/Map'
import { PROVIDER_TYPES } from '@/lib/domain'
import { fotoDemoLocal } from '@/lib/demo-fotos'
import { imagenesPrestadores, TIPOS_HOSPEDAJE } from '@/lib/imagenes-ia'
import { listProviders, providerLayer } from '@/lib/public-data'
import { leerRegistro, textoTenedores } from '@/lib/registro'

export const revalidate = 300

export const metadata: Metadata = {
  title: 'Directorio de prestadores — Dónde dormir y comer',
  description: 'Hospedajes y restaurantes del Directorio Nacional de Prestadores Calificados del MINCETUR y mercados de Ayacucho.',
  alternates: { canonical: '/prestadores' },
}

const GROUPS: Record<string, { label: string; types: string[] }> = {
  alojamiento: { label: 'Alojamiento', types: ['HOTEL', 'HOSTAL', 'ALOJAMIENTO'] },
  restaurante: { label: 'Restaurantes', types: ['RESTAURANTE'] },
  mercado: { label: 'Mercados', types: ['MERCADO'] },
  agencia: { label: 'Agencias y guías', types: ['AGENCIA', 'OPERADOR', 'GUIA'] },
}

const titulo = (s: string) => s.toLowerCase().replace(/(^|\s)\p{L}/gu, (c) => c.toUpperCase())

export default async function ProvidersPage({ searchParams }: PageProps<'/prestadores'>) {
  const sp = await searchParams
  const tipo = typeof sp.tipo === 'string' && GROUPS[sp.tipo] ? sp.tipo : ''
  const q = typeof sp.q === 'string' ? sp.q : ''
  const distrito = typeof sp.distrito === 'string' ? sp.distrito : ''
  const view = sp.vista === 'mapa' ? 'mapa' : 'lista'

  const todos = await listProviders({ sort: 'nombre' })
  const imagenes = imagenesPrestadores(todos)
  const distritos = [...new Set(todos.map((p) => p.district).filter((d): d is string => !!d))].sort((a, b) => a.localeCompare(b, 'es'))
  const items = todos.filter((p) =>
    (!tipo || GROUPS[tipo].types.includes(p.type)) &&
    (!q || p.trade_name.toLowerCase().includes(q.toLowerCase()) || p.address?.toLowerCase().includes(q.toLowerCase())) &&
    (!distrito || p.district === distrito))

  const link = (patch: Record<string, string>) => {
    const u = new URLSearchParams({ ...(tipo && { tipo }), ...(q && { q }), ...(distrito && { distrito }), ...(view === 'mapa' && { vista: 'mapa' }), ...patch })
    for (const [k, v] of [...u.entries()]) if (!v) u.delete(k)
    const s = u.toString()
    return s ? `/prestadores?${s}` : '/prestadores'
  }

  return (
    <>
      <section className="bg-crema">
        <div className="mx-auto max-w-6xl px-4 pb-10 pt-8">
          <nav aria-label="Ruta de navegación" className="text-xs">
            <Link href="/" className="text-muted hover:underline">Inicio</Link> <span className="text-muted">›</span>{' '}
            <span className="font-semibold text-brand-600">Directorio de servicios</span>
          </nav>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-6">
            <div>
              <h1 className="max-w-xl font-display text-4xl font-semibold leading-tight sm:text-5xl">Directorio de prestadores</h1>
              <p className="mt-3 max-w-xl text-muted">Hospedajes y restaurantes inscritos en el registro oficial del MINCETUR, y mercados de Ayacucho.</p>
            </div>
            <div className="flex items-center gap-3 rounded-2xl border border-line bg-white p-4 shadow-sm">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-andes-600 text-white" aria-hidden>✓</span>
              <span className="text-sm"><span className="block font-semibold">Registro MINCETUR</span><span className="text-xs text-muted">Directorio Nacional de Prestadores Calificados</span></span>
            </div>
          </div>

          <div className="mt-8 flex flex-col gap-3 rounded-2xl border border-line bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
            <nav aria-label="Tipo de prestador" className="flex flex-wrap gap-2">
              <Link href={link({ tipo: '' })} aria-current={!tipo} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${!tipo ? 'bg-brand-500 text-white' : 'bg-crema hover:bg-brand-50'}`}>Todos ({todos.length})</Link>
              {Object.entries(GROUPS).map(([key, g]) => (
                <Link key={key} href={link({ tipo: key })} aria-current={tipo === key}
                  className={`rounded-full px-4 py-1.5 text-sm font-semibold ${tipo === key ? 'bg-brand-500 text-white' : 'bg-crema hover:bg-brand-50'}`}>
                  {g.label} ({todos.filter((p) => g.types.includes(p.type)).length})
                </Link>
              ))}
            </nav>
            <form className="flex flex-wrap gap-2" role="search">
              {tipo && <input type="hidden" name="tipo" value={tipo} />}
              {view === 'mapa' && <input type="hidden" name="vista" value="mapa" />}
              <label className="sr-only" htmlFor="q">Buscar por nombre o dirección</label>
              <input id="q" name="q" defaultValue={q} placeholder="Buscar nombre o dirección" className="field w-56" />
              <label className="sr-only" htmlFor="distrito">Distrito</label>
              <select id="distrito" name="distrito" defaultValue={distrito} className="field w-auto">
                <option value="">Todos los distritos</option>
                {distritos.map((d) => <option key={d} value={d}>{titulo(d)}</option>)}
              </select>
              <button className="btn-primary">Buscar</button>
            </form>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-12">
        <div className="mb-4 flex items-center justify-between text-sm">
          <h2 className="font-display text-2xl font-semibold">Catálogo de establecimientos</h2>
          <div className="flex items-center gap-3">
            <span className="text-muted">Mostrando {items.length}</span>
            <Link href={link({ vista: '' })} className={view === 'lista' ? 'btn-primary' : 'btn-secondary'}>Lista</Link>
            <Link href={link({ vista: 'mapa' })} className={view === 'mapa' ? 'btn-primary' : 'btn-secondary'}>Mapa</Link>
          </div>
        </div>

        {view === 'mapa' ? (
          <>
            <Map height={520} cluster titulo="Directorio de prestadores" points={items.filter((p) => p.latitude != null).map((p) => ({
              id: p.id, lat: p.latitude!, lng: p.longitude!, title: p.trade_name,
              subtitle: PROVIDER_TYPES[p.type as keyof typeof PROVIDER_TYPES], href: `/prestadores/${p.slug}`, layer: providerLayer(p.type),
            }))} />
            <p className="mt-2 text-xs text-muted">Solo aparecen en el mapa los establecimientos con ubicación verificada.</p>
          </>
        ) : items.length === 0 ? (
          <p className="rounded-2xl border border-line bg-white p-8 text-center text-muted">No hay establecimientos con esos filtros.</p>
        ) : (
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((p) => {
              const propia = fotoDemoLocal(p.slug) ?? p.cover_image_url
              const img = propia ?? imagenes.get(p.slug) ?? null
              const reg = leerRegistro(p.description)
              const estrellas = reg?.tipo === 'hospedaje' ? reg.estrellas : 0
              const etiqueta = reg?.tipo === 'restaurante'
                ? `${reg.clase} · ${textoTenedores(reg.tenedores)}`
                : `${PROVIDER_TYPES[p.type as keyof typeof PROVIDER_TYPES]}${estrellas > 0 ? ` ${estrellas} estrella${estrellas > 1 ? 's' : ''}` : ''}`
              const mincetur = p.description?.includes('MINCETUR')
              return (
                <li key={p.id} className="flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
                  <Link href={`/prestadores/${p.slug}`} className="relative block h-48 overflow-hidden bg-crema">
                    {img && (img.endsWith('.svg')
                      // eslint-disable-next-line @next/next/no-img-element -- ilustración SVG local
                      ? <img src={img} alt="" className="h-full w-full object-cover" />
                      : <Image src={img} alt="" fill sizes="(max-width: 768px) 100vw, 33vw" className="object-cover" />)}
                    {mincetur && <span className="absolute left-3 top-3 rounded-full bg-andes-600 px-2.5 py-0.5 text-xs font-semibold text-white shadow">✓ Registro MINCETUR</span>}
                    {!propia && img?.endsWith('.webp') && <span className="absolute bottom-2 left-2 rounded bg-black/60 px-2 py-0.5 text-[11px] text-white">Imagen ilustrativa (IA)</span>}
                  </Link>
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-brand-600">{etiqueta}</span>
                      <span className="text-muted">{p.district && titulo(p.district)}</span>
                    </div>
                    <h3 className="mt-2 font-display text-xl font-semibold"><Link href={`/prestadores/${p.slug}`} className="hover:text-brand-600">{titulo(p.trade_name)}</Link></h3>
                    {estrellas > 0 && <p className="text-amber-500" aria-hidden>{'★'.repeat(estrellas)}</p>}
                    <p className="mt-1 line-clamp-2 text-sm text-muted">
                      {reg?.tipo === 'restaurante'
                        ? [p.address, reg.mesas && reg.sillas && `${reg.mesas} mesas · ${reg.sillas} sillas`].filter(Boolean).join(' · ')
                        : p.description?.split('. Establecimiento')[0].split('. Ubicación')[0]}
                    </p>
                    <div className="mt-auto flex items-center justify-between border-t border-line pt-4 text-xs">
                      <Link href={`/prestadores/${p.slug}`} className="font-semibold hover:underline">Ver ficha</Link>
                      {TIPOS_HOSPEDAJE.includes(p.type) && <Link href={`/reservas?hospedaje=${p.slug}`} className="font-semibold text-brand-600 hover:underline">Solicitar reserva →</Link>}
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </>
  )
}
