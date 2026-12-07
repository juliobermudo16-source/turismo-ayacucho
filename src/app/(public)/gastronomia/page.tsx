import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { fotoDemoLocal } from '@/lib/demo-fotos'
import { GRUPOS_GASTRONOMIA, PLATOS } from '@/lib/gastronomia'
import { imagenesPrestadores } from '@/lib/imagenes-ia'
import { listProviders } from '@/lib/public-data'
import { leerRegistro, textoTenedores } from '@/lib/registro'
import { CATEGORIAS_RESTAURANTE, cumpleCategoria, OTRAS_ZONAS, ZONAS_COMIDA, zonaDe } from '@/lib/restaurantes'

export const revalidate = 300

export const metadata: Metadata = {
  title: 'Dónde comer en Ayacucho — Restaurantes y platos típicos',
  description: 'Restaurantes de Ayacucho registrados en el directorio del MINCETUR, por zona y categoría, y los platos y bebidas típicos de la región.',
  alternates: { canonical: '/gastronomia' },
}

const titulo = (s: string) => (s === s.toUpperCase() ? s.toLowerCase().replace(/(^|\s)\p{L}/gu, (c) => c.toUpperCase()) : s)
const sinTildes = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

function FotoPlato({ src, nombre }: { src?: string; nombre: string }) {
  if (!src) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-amber-100 via-orange-100 to-rose-100">
        <span className="px-4 text-center font-display text-lg font-semibold text-brand-700/70">{nombre}</span>
      </div>
    )
  }
  return (
    <>
      <Image src={src} alt={`Ilustración de ${nombre}`} fill sizes="(max-width: 768px) 100vw, 25vw" className="object-cover" />
      <span className="absolute bottom-2 left-2 rounded bg-black/60 px-2 py-0.5 text-[11px] text-white">Imagen ilustrativa (IA)</span>
    </>
  )
}

const chip = (activo: boolean) =>
  `rounded-full px-4 py-1.5 text-sm font-semibold ${activo ? 'bg-brand-500 text-white' : 'bg-crema text-ink hover:bg-brand-50'}`

export default async function GastronomiaPage({ searchParams }: PageProps<'/gastronomia'>) {
  const sp = await searchParams
  const texto = (v: unknown) => (typeof v === 'string' ? v : '')
  const grupo = GRUPOS_GASTRONOMIA.find((g) => g.clave === sp.tipo) ?? GRUPOS_GASTRONOMIA[0]
  const platos = PLATOS.filter((p) => !grupo.clave || p.grupo === grupo.clave)
  const portada = PLATOS.filter((p) => p.imagen).slice(0, 2)

  const lugares = await listProviders({ types: ['RESTAURANTE', 'MERCADO'] })
  const imagenes = imagenesPrestadores(lugares)
  const restaurantes = lugares
    .filter((l) => l.type === 'RESTAURANTE')
    .map((l) => ({ ...l, registro: leerRegistro(l.description), zona: zonaDe(l.district) }))
  const mercados = lugares.filter((l) => l.type === 'MERCADO')

  const zonas = [...ZONAS_COMIDA, OTRAS_ZONAS]
    .map((z) => ({ clave: z.clave, etiqueta: z.etiqueta, n: restaurantes.filter((r) => r.zona === z.clave).length }))
    .filter((z) => z.n > 0)
  const zona = zonas.some((z) => z.clave === sp.zona) ? texto(sp.zona) : ''
  const categoria = CATEGORIAS_RESTAURANTE.some((c) => c.clave === sp.cat) ? texto(sp.cat) : ''
  const q = texto(sp.q).trim().slice(0, 60)

  const enZona = restaurantes.filter((r) => !zona || r.zona === zona)
  const visibles = enZona.filter((r) =>
    cumpleCategoria(r.registro, categoria) &&
    (!q || sinTildes(`${r.trade_name} ${r.address ?? ''}`).includes(sinTildes(q))))
  const turisticos = restaurantes.filter((r) => r.registro?.tipo === 'restaurante' && r.registro.turistico).length
  const hayFiltros = !!(zona || categoria || q)

  const enlace = (cambios: Record<string, string>, ancla: string) => {
    const u = new URLSearchParams({ ...(zona && { zona }), ...(categoria && { cat: categoria }), ...(q && { q }), ...(grupo.clave && { tipo: grupo.clave }), ...cambios })
    for (const [k, v] of [...u.entries()]) if (!v) u.delete(k)
    const s = u.toString()
    return `/gastronomia${s ? `?${s}` : ''}#${ancla}`
  }

  return (
    <>
      <section className="bg-crema">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 pb-12 pt-8 lg:grid-cols-2 lg:items-center">
          <div>
            <nav aria-label="Ruta de navegación" className="text-xs">
              <Link href="/" className="text-muted hover:underline">Inicio</Link> <span className="text-muted">›</span>{' '}
              <span className="font-semibold text-brand-600">Dónde comer</span>
            </nav>
            <h1 className="mt-4 font-display text-4xl font-semibold leading-tight sm:text-5xl">Dónde comer en Ayacucho</h1>
            <p className="mt-3 max-w-lg text-muted">
              Restaurantes registrados en el directorio del MINCETUR, de la ciudad de Huamanga a Quinua, y los sabores que no te puedes perder:
              puca picante, mondongo, cuy con qapchi y chicha de jora.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href="#restaurantes" className="btn-primary">Ver restaurantes</a>
              <a href="#platos" className="btn-secondary">Qué probar</a>
            </div>
            <dl className="mt-8 grid max-w-md grid-cols-3 gap-4">
              {[
                [String(restaurantes.length), 'restaurantes'],
                [String(zonas.length), zonas.length === 1 ? 'zona' : 'zonas'],
                [String(turisticos), turisticos === 1 ? 'restaurante turístico' : 'restaurantes turísticos'],
              ].map(([n, t]) => (
                <div key={t} className="rounded-2xl bg-white p-3 text-center shadow-sm">
                  <dt className="sr-only">{t}</dt>
                  <dd><span className="block font-display text-2xl font-semibold text-brand-600">{n}</span><span className="text-xs text-muted">{t}</span></dd>
                </div>
              ))}
            </dl>
          </div>
          {portada.length > 0 && (
            <div className="grid grid-cols-2 gap-4">
              {portada.map((p) => (
                <div key={p.slug} className="relative aspect-[4/5] overflow-hidden rounded-2xl border border-line bg-white">
                  <FotoPlato src={p.imagen} nombre={p.nombre} />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Restaurantes */}
      <section id="restaurantes" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-12">
        <h2 className="font-display text-3xl font-semibold">Restaurantes</h2>
        <p className="mt-2 max-w-3xl text-muted">
          Registrados en el Directorio Nacional de Prestadores de Servicios Turísticos Calificados del MINCETUR, con su categoría en tenedores.
          Horarios, carta y precios: confírmalos con cada establecimiento.
        </p>

        <div className="mt-6 space-y-4 rounded-2xl border border-line bg-white p-4 shadow-sm">
          <nav aria-label="Zona" className="flex flex-wrap gap-2">
            <Link href={enlace({ zona: '' }, 'restaurantes')} aria-current={!zona} className={chip(!zona)}>Todas las zonas ({restaurantes.length})</Link>
            {zonas.map((z) => (
              <Link key={z.clave} href={enlace({ zona: z.clave }, 'restaurantes')} aria-current={zona === z.clave} className={chip(zona === z.clave)}>
                {z.etiqueta} ({z.n})
              </Link>
            ))}
          </nav>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <nav aria-label="Categoría" className="flex flex-wrap gap-2">
              <Link href={enlace({ cat: '' }, 'restaurantes')} aria-current={!categoria} className={chip(!categoria)}>Todas las categorías</Link>
              {CATEGORIAS_RESTAURANTE.map((c) => {
                const n = enZona.filter((r) => cumpleCategoria(r.registro, c.clave)).length
                if (n === 0 && categoria !== c.clave) return null
                return (
                  <Link key={c.clave} href={enlace({ cat: c.clave }, 'restaurantes')} aria-current={categoria === c.clave} className={chip(categoria === c.clave)}>
                    {c.etiqueta} ({n})
                  </Link>
                )
              })}
            </nav>
            <form role="search" action="/gastronomia#restaurantes" className="flex gap-2">
              {zona && <input type="hidden" name="zona" value={zona} />}
              {categoria && <input type="hidden" name="cat" value={categoria} />}
              {grupo.clave && <input type="hidden" name="tipo" value={grupo.clave} />}
              <label className="sr-only" htmlFor="q-restaurante">Buscar restaurante por nombre o dirección</label>
              <input id="q-restaurante" name="q" defaultValue={q} placeholder="Nombre o dirección" className="field w-56" />
              <button className="btn-primary">Buscar</button>
            </form>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between text-sm">
          <p className="text-muted" aria-live="polite">
            {visibles.length === 1 ? '1 restaurante' : `${visibles.length} restaurantes`}
            {zona && ` en ${zonas.find((z) => z.clave === zona)?.etiqueta}`}
          </p>
          {hayFiltros && <Link href="/gastronomia#restaurantes" className="font-semibold text-brand-600 hover:underline">Quitar filtros</Link>}
        </div>

        {visibles.length === 0 ? (
          <p className="mt-4 rounded-2xl border border-line bg-white p-8 text-center text-muted">No hay restaurantes con esos filtros.</p>
        ) : (
          <ul className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {visibles.map((r) => {
              const propia = fotoDemoLocal(r.slug) ?? r.cover_image_url
              const img = propia ?? imagenes.get(r.slug)
              const reg = r.registro?.tipo === 'restaurante' ? r.registro : null
              const nombre = titulo(r.trade_name)
              const distrito = r.district ? titulo(r.district) : null
              const mapa = r.latitude != null && r.longitude != null
                ? `https://www.google.com/maps/search/?api=1&query=${r.latitude},${r.longitude}`
                : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([nombre, r.address, distrito, 'Ayacucho, Perú'].filter(Boolean).join(', '))}`
              return (
                <li key={r.id} className="flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
                  <Link href={`/prestadores/${r.slug}`} className="relative block h-40 overflow-hidden bg-crema" tabIndex={-1} aria-hidden>
                    {img && <Image src={img} alt="" fill sizes="(max-width: 768px) 100vw, 33vw" className="object-cover" />}
                    {reg?.turistico && <span className="absolute left-3 top-3 rounded-full bg-andes-600 px-2.5 py-0.5 text-xs font-semibold text-white shadow">Restaurante turístico</span>}
                    {!propia && img && <span className="absolute bottom-2 left-2 rounded bg-black/60 px-2 py-0.5 text-[11px] text-white">Imagen ilustrativa (IA)</span>}
                  </Link>
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-brand-600">{reg ? textoTenedores(reg.tenedores) : 'Restaurante'}</span>
                      <span className="text-right text-muted">{distrito}</span>
                    </div>
                    <h3 className="mt-2 font-display text-lg font-semibold leading-snug">
                      <Link href={`/prestadores/${r.slug}`} className="hover:text-brand-600">{nombre}</Link>
                    </h3>
                    {r.address && <p className="mt-1 text-sm text-muted">{r.address}</p>}
                    {reg?.mesas && reg.sillas && <p className="mt-1 text-xs text-muted">{reg.mesas} mesas · {reg.sillas} sillas</p>}
                    <div className="mt-auto flex items-center justify-between gap-2 border-t border-line pt-4 text-xs">
                      <Link href={`/prestadores/${r.slug}`} className="font-semibold hover:underline">Ver ficha</Link>
                      <a href={mapa} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-600 hover:underline">Ver en Google Maps ↗</a>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        )}

        {mercados.length > 0 && (!zona || zona === 'huamanga') && (
          <aside className="mt-10 rounded-2xl bg-crema p-6">
            <h3 className="font-display text-xl font-semibold">También: mercados</h3>
            <p className="mt-1 text-sm text-muted">Para probar mondongo, pan chapla, quesos y frutas del valle a precio de mercado.</p>
            <ul className="mt-4 flex flex-wrap gap-3">
              {mercados.map((m) => (
                <li key={m.id}>
                  <Link href={`/prestadores/${m.slug}`} className="block rounded-xl border border-line bg-white px-4 py-3 text-sm font-semibold shadow-sm hover:shadow-md">
                    {titulo(m.trade_name)}
                    {m.address && <span className="block text-xs font-normal text-muted">{m.address}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </aside>
        )}
      </section>

      {/* Platos */}
      <section id="platos" className="scroll-mt-24 bg-crema py-14">
        <div className="mx-auto max-w-6xl px-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-3xl font-semibold">Qué probar</h2>
              <p className="mt-2 max-w-xl text-muted">Recetas de picantería, pan de horno de leña, bebidas fermentadas y macerados de los valles interandinos.</p>
            </div>
            <nav aria-label="Tipo de plato" className="flex flex-wrap gap-2">
              {GRUPOS_GASTRONOMIA.map((g) => {
                const n = g.clave ? PLATOS.filter((p) => p.grupo === g.clave).length : PLATOS.length
                const activo = g.clave === grupo.clave
                return (
                  <Link key={g.clave} href={enlace({ tipo: g.clave }, 'platos')} aria-current={activo}
                    className={`rounded-full px-4 py-1.5 text-sm font-semibold ${activo ? 'bg-brand-500 text-white' : 'bg-white text-ink hover:bg-brand-50'}`}>
                    {g.etiqueta} ({n})
                  </Link>
                )
              })}
            </nav>
          </div>
          <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {platos.map((p) => (
              <li key={p.slug} className="flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
                <div className="relative h-44"><FotoPlato src={p.imagen} nombre={p.nombre} /></div>
                <div className="flex flex-1 flex-col p-5">
                  <span className="w-fit rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700">{p.etiqueta}</span>
                  <h3 className="mt-3 font-display text-xl font-semibold">{p.nombre}</h3>
                  <p className="mt-1 text-sm text-muted">{p.descripcion}</p>
                  <p className="mt-auto border-t border-line pt-3 text-xs">
                    <span className="font-semibold text-brand-600">Dónde probar: </span>
                    <Link href={p.dondeProbar.href} className="hover:underline">{p.dondeProbar.texto}</Link>
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  )
}
