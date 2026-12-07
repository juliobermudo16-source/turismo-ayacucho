import type { Metadata } from 'next'
import Link from 'next/link'
import { listProviders } from '@/lib/public-data'
import { ReservaDemo, type HospedajeReserva } from './ReservaDemo'

export const revalidate = 300

export const metadata: Metadata = {
  title: 'Solicitud de reserva (demostración)',
  description: 'Módulo de demostración de solicitud de reserva en hospedajes registrados de Ayacucho.',
  alternates: { canonical: '/reservas' },
  robots: { index: false, follow: true },
}

const IMAGEN: Record<string, string> = {
  HOTEL: '/images/ia-stitch/hotel-patio.webp',
  HOSTAL: '/images/ia-stitch/hotel-habitacion.webp',
  ALOJAMIENTO: '/images/ia-stitch/ecolodge-quinua.webp',
}
const titulo = (s: string) => s.toLowerCase().replace(/(^|\s)\p{L}/gu, (c) => c.toUpperCase())

export default async function ReservasPage({ searchParams }: PageProps<'/reservas'>) {
  const sp = await searchParams
  const inicial = typeof sp.hospedaje === 'string' ? sp.hospedaje : undefined
  const lista = await listProviders({ types: ['HOTEL', 'HOSTAL', 'ALOJAMIENTO'], sort: 'nombre' })
  const hospedajes: HospedajeReserva[] = lista.map((p) => ({
    slug: p.slug,
    nombre: titulo(p.trade_name),
    tipo: p.type,
    distrito: p.district ? titulo(p.district) : null,
    detalle: p.description?.split('. Establecimiento')[0] ?? '',
    web: p.website,
    imagen: IMAGEN[p.type] ?? IMAGEN.HOTEL,
  }))

  return (
    <>
      <section className="bg-crema">
        <div className="mx-auto max-w-6xl px-4 pb-10 pt-8">
          <nav aria-label="Ruta de navegación" className="text-xs">
            <Link href="/" className="text-muted hover:underline">Inicio</Link> <span className="text-muted">›</span>{' '}
            <Link href="/prestadores?tipo=alojamiento" className="text-muted hover:underline">Hospedajes</Link> <span className="text-muted">›</span>{' '}
            <span className="font-semibold text-brand-600">Solicitud de reserva</span>
          </nav>
          <h1 className="mt-4 font-display text-4xl font-semibold leading-tight sm:text-5xl">Reserva tu estadía en Ayacucho</h1>
          <p className="mt-3 max-w-2xl text-muted">
            Elige un hospedaje registrado en el MINCETUR, selecciona tus fechas y prepara tu solicitud de disponibilidad.
          </p>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-4 py-12">
        <ReservaDemo hospedajes={hospedajes} inicial={inicial} />
      </section>
    </>
  )
}
