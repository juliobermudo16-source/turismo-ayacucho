import Image from 'next/image'
import Link from 'next/link'
import { formatearAltitud, formatearDistancia, formatearTiempo } from '@/lib/viaje'

export type AtractivoTarjeta = {
  name: string
  slug: string
  summary: string | null
  province: string | null
  district: string | null
  latitude: number
  longitude: number
  cover_image_url: string | null
  cover_credit: string | null
  altitude_m: number | null
  road_km: number | null
  road_minutes: number | null
  categories: { name: string; slug: string } | null
}

const COLOR_CATEGORIA: Record<string, string> = {
  natural: 'bg-green-100 text-green-800',
  arqueologico: 'bg-brand-50 text-brand-700',
  historico: 'bg-amber-100 text-amber-800',
  religioso: 'bg-amber-100 text-amber-800',
  artesanal: 'bg-rose-100 text-rose-800',
}

export function enlaceComoLlegar(lat: number, lng: number) {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`
}

/** Imagen del atractivo o, si no tiene foto libre, un bloque con su categoría (nunca una foto de otro lugar). */
export function ImagenAtractivo({ a, sizes, className = '' }: { a: Pick<AtractivoTarjeta, 'name' | 'cover_image_url' | 'cover_credit' | 'categories'>; sizes: string; className?: string }) {
  if (!a.cover_image_url) {
    return (
      <div className={`flex h-full w-full items-center justify-center bg-gradient-to-br from-amber-100 via-brand-50 to-green-100 ${className}`}>
        <span className="px-6 text-center font-display text-lg font-semibold text-brand-700/70">{a.categories?.name ?? 'Atractivo'}<br /><span className="text-xs font-sans font-normal text-muted">Sin foto libre disponible</span></span>
      </div>
    )
  }
  const esIa = a.cover_credit?.includes('IA')
  return (
    <>
      <Image src={a.cover_image_url} alt={`Fotografía de ${a.name}`} fill sizes={sizes} className={`object-cover ${className}`} />
      {esIa && <span className="absolute bottom-2 left-2 rounded bg-black/60 px-2 py-0.5 text-[11px] text-white">Imagen ilustrativa (IA)</span>}
    </>
  )
}

export function AttractionCard({ a }: { a: AtractivoTarjeta }) {
  const color = COLOR_CATEGORIA[a.categories?.slug ?? ''] ?? 'bg-stone-100 text-stone-700'
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg">
      <Link href={`/atractivos/${a.slug}`} className="relative block h-52 overflow-hidden" aria-label={`Ver ficha de ${a.name}`}>
        <ImagenAtractivo a={a} sizes="(max-width: 768px) 100vw, 33vw" className="transition duration-500 group-hover:scale-105" />
      </Link>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className={`rounded-full px-2.5 py-0.5 font-semibold ${color}`}>{a.categories?.name}</span>
          <span className="text-muted">{formatearAltitud(a.altitude_m)}</span>
        </div>
        <h3 className="mt-3 font-display text-xl font-semibold leading-snug">
          <Link href={`/atractivos/${a.slug}`} className="hover:text-brand-600">{a.name}</Link>
        </h3>
        <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-andes-700">{[a.district, a.province].filter(Boolean).join(' · ')}</p>
        {a.summary && <p className="mt-2 line-clamp-3 text-sm text-muted">{a.summary}</p>}
        <div className="mt-auto flex items-center justify-between gap-2 border-t border-line pt-4 text-xs">
          <span className="text-muted">{formatearDistancia(a.road_km)} · {formatearTiempo(a.road_minutes)}</span>
          <a href={enlaceComoLlegar(a.latitude, a.longitude)} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-600 hover:underline">
            Cómo llegar ↗
          </a>
        </div>
      </div>
    </article>
  )
}
