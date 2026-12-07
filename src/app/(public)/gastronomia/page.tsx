import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { GRUPOS_GASTRONOMIA, PLATOS } from '@/lib/gastronomia'
import { listProviders } from '@/lib/public-data'

export const revalidate = 300

export const metadata: Metadata = {
  title: 'Sabores y bebidas de Ayacucho',
  description: 'Platos típicos, bebidas tradicionales, panadería y dónde comer en Ayacucho.',
  alternates: { canonical: '/gastronomia' },
}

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

export default async function GastronomiaPage({ searchParams }: PageProps<'/gastronomia'>) {
  const sp = await searchParams
  const grupo = GRUPOS_GASTRONOMIA.find((g) => g.clave === sp.tipo) ?? GRUPOS_GASTRONOMIA[0]
  const platos = PLATOS.filter((p) => !grupo.clave || p.grupo === grupo.clave)
  const lugares = await listProviders({ types: ['RESTAURANTE', 'MERCADO'] })
  const portada = PLATOS.filter((p) => p.imagen).slice(0, 2)

  return (
    <>
      <section className="bg-crema">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 pb-12 pt-8 lg:grid-cols-2 lg:items-center">
          <div>
            <nav aria-label="Ruta de navegación" className="text-xs">
              <Link href="/" className="text-muted hover:underline">Inicio</Link> <span className="text-muted">›</span>{' '}
              <span className="font-semibold text-brand-600">Comidas y bebidas</span>
            </nav>
            <h1 className="mt-4 font-display text-4xl font-semibold leading-tight sm:text-5xl">Sabores y bebidas de Ayacucho</h1>
            <p className="mt-3 max-w-lg text-muted">
              Recetas de picantería, pan de horno de leña, bebidas fermentadas y macerados de los valles interandinos.
            </p>
            <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Filtrar">
              {GRUPOS_GASTRONOMIA.map((g) => {
                const n = g.clave ? PLATOS.filter((p) => p.grupo === g.clave).length : PLATOS.length
                return (
                  <Link key={g.clave} href={g.clave ? `/gastronomia?tipo=${g.clave}` : '/gastronomia'} aria-current={g.clave === grupo.clave}
                    className={`rounded-full px-4 py-1.5 text-sm font-semibold ${g.clave === grupo.clave ? 'bg-brand-500 text-white' : 'bg-white text-ink hover:bg-brand-50'}`}>
                    {g.etiqueta} ({n})
                  </Link>
                )
              })}
            </div>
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

      <section className="mx-auto max-w-6xl px-4 py-12">
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {platos.map((p) => (
            <li key={p.slug} className="flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
              <div className="relative h-44"><FotoPlato src={p.imagen} nombre={p.nombre} /></div>
              <div className="flex flex-1 flex-col p-5">
                <span className="w-fit rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700">{p.etiqueta}</span>
                <h2 className="mt-3 font-display text-xl font-semibold">{p.nombre}</h2>
                <p className="mt-1 text-sm text-muted">{p.descripcion}</p>
                <p className="mt-auto border-t border-line pt-3 text-xs">
                  <span className="font-semibold text-brand-600">Dónde probar: </span>
                  <Link href={p.dondeProbar.href} className="hover:underline">{p.dondeProbar.texto}</Link>
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section id="donde-comer" className="scroll-mt-24 bg-crema py-14">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="font-display text-3xl font-semibold">Dónde comer</h2>
          <p className="mt-2 text-muted">Restaurantes y mercados con ubicación verificada en OpenStreetMap.</p>
          {lugares.length === 0 ? (
            <p className="mt-6 text-muted">Pronto se agregarán restaurantes verificados.</p>
          ) : (
            <ul className="mt-6 grid gap-4 md:grid-cols-2">
              {lugares.map((l) => (
                <li key={l.id}>
                  <Link href={`/prestadores/${l.slug}`} className="block rounded-2xl border border-line bg-white p-5 shadow-sm hover:shadow-md">
                    <span className="text-xs font-semibold uppercase tracking-wide text-andes-700">{l.type === 'MERCADO' ? 'Mercado' : 'Restaurante'}</span>
                    <span className="mt-1 block font-display text-xl font-semibold">{l.trade_name}</span>
                    {l.address && <span className="block text-sm text-muted">{l.address}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </>
  )
}
