import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { getMapPoints } from '@/lib/public-data'
import { ASISTENCIA, MATRIZ_ALTITUD, PROVINCIAS } from '@/lib/territorio'
import { MapExplorer } from './MapExplorer'
import { formatearMiles } from '@/lib/viaje'

export const metadata: Metadata = {
  title: 'Mapa turístico, zonificación y asistencia',
  description: 'Mapa interactivo, las 11 provincias de Ayacucho por corredor, pisos altitudinales y contactos de asistencia al turista.',
  alternates: { canonical: '/mapa' },
}

export const revalidate = 300

export default async function MapPage() {
  const points = await getMapPoints()
  const corredores = [
    { clave: 'norte', titulo: 'Corredor norte y centro', subtitulo: 'Eje Huamanga', color: 'text-brand-600' },
    { clave: 'sur', titulo: 'Corredor sur', subtitulo: 'Eje Nazca – Puquio', color: 'text-andes-700' },
  ] as const

  return (
    <>
      <section className="bg-crema">
        <div className="mx-auto max-w-6xl px-4 pb-8 pt-8">
          <nav aria-label="Ruta de navegación" className="text-xs">
            <Link href="/" className="text-muted hover:underline">Inicio</Link> <span className="text-muted">›</span>{' '}
            <span className="font-semibold text-brand-600">Mapa y asistencia</span>
          </nav>
          <h1 className="mt-4 font-display text-4xl font-semibold sm:text-5xl">Mapa turístico</h1>
          <p className="mt-3 max-w-2xl text-muted">
            Activa o desactiva capas, busca lo que hay cerca de ti y consulta las provincias por corredor, los pisos altitudinales y los contactos de asistencia.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-10">
        <Suspense fallback={<div className="h-[560px] rounded-2xl bg-stone-200" />}>
          <MapExplorer points={points} />
        </Suspense>
      </div>

      <section className="mx-auto grid max-w-6xl gap-6 px-4 pb-12 lg:grid-cols-[1.6fr_1fr]">
        <div className="rounded-2xl border border-line bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-2xl font-semibold">Las 11 provincias por eje de acceso</h2>
            <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-andes-700">Base OpenStreetMap</span>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {corredores.map((c) => (
              <div key={c.clave} className="rounded-xl bg-crema p-4">
                <p className={`text-xs font-semibold uppercase tracking-wide ${c.color}`}>{c.titulo} · {c.subtitulo}</p>
                <ol className="mt-3 space-y-2 text-sm">
                  {PROVINCIAS.filter((p) => p.corredor === c.clave).map((p) => (
                    <li key={p.nombre}>
                      <span className="font-semibold">{p.nombre}</span> <span className="text-muted">({p.capital}, {formatearMiles(p.altitud)} m)</span>
                      <span className="block text-xs text-muted">{p.vocacion}</span>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-muted">Altitud de la capital provincial. Conectividad principal: vía Los Libertadores (desde Lima e Ica).</p>
        </div>

        <aside className="rounded-2xl border border-line bg-white p-6 shadow-sm">
          <h2 className="font-display text-2xl font-semibold">Asistencia y seguridad</h2>
          <ul className="mt-4 divide-y divide-line">
            {ASISTENCIA.map((a) => (
              <li key={a.titulo} className="py-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-semibold">{a.titulo}</p>
                  <a href={`tel:${a.telefono.replace(/\s/g, '')}`} className="shrink-0 font-semibold text-brand-600">{a.telefono}</a>
                </div>
                <p className="text-sm text-muted">{a.detalle}</p>
              </li>
            ))}
          </ul>
          <Link href="/planificador" className="btn-primary mt-4 w-full">Ver las rutas recomendadas</Link>
        </aside>
      </section>

      <section className="bg-crema py-14">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="font-display text-3xl font-semibold">Matriz de altitud y recomendaciones climáticas</h2>
          <div className="mt-6 overflow-x-auto rounded-2xl border border-line bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-stone-50 text-xs uppercase text-muted">
                <tr><th className="p-3">Piso altitudinal</th><th className="p-3">Rango</th><th className="p-3">Destinos representativos</th><th className="p-3">Recomendaciones al visitante</th></tr>
              </thead>
              <tbody>
                {MATRIZ_ALTITUD.map((m) => (
                  <tr key={m.zona} className="border-t border-line align-top">
                    <td className="p-3 font-semibold">{m.zona}</td>
                    <td className="whitespace-nowrap p-3">{m.rango}</td>
                    <td className="p-3 text-muted">{m.destinos}</td>
                    <td className="p-3">{m.recomendacion}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </>
  )
}
