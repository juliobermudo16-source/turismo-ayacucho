import Image from 'next/image'
import Link from 'next/link'

export function PlaceCard({
  href,
  title,
  subtitle,
  text,
  image,
  badge,
  imageNote,
}: {
  href: string
  title: string
  subtitle?: string | null
  text?: string | null
  image?: string | null
  badge?: string | null
  /** Aviso sobre la imagen, p. ej. "Imagen ilustrativa (IA)". */
  imageNote?: string | null
}) {
  return (
    <Link href={href} className="group flex flex-col overflow-hidden rounded-xl border border-line bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:border-brand-100 hover:shadow-lg">
      <div className="relative aspect-[16/10] overflow-hidden bg-gradient-to-br from-inca-oro/30 via-brand-100 to-andes-600/20">
        {image?.endsWith('.svg') ? (
          // eslint-disable-next-line @next/next/no-img-element -- ilustración SVG local
          <img src={image} alt="" className="absolute inset-0 h-full w-full object-cover" />
        ) : image ? (
          <Image src={image} alt="" fill sizes="(max-width: 640px) 100vw, 33vw" className="object-cover transition duration-500 group-hover:scale-105" />
        ) : (
          <span aria-hidden className="absolute inset-0 flex items-center justify-center px-6 text-center font-bold uppercase tracking-widest text-brand-700/60">
            {badge ?? 'Turismo Ayacucho'}
          </span>
        )}
        {badge && <span className="absolute left-3 top-3 rounded-full bg-brand-500 px-2.5 py-0.5 text-xs font-semibold text-white shadow">{badge}</span>}
        {imageNote && <span className="absolute bottom-2 left-2 rounded bg-black/60 px-2 py-0.5 text-[11px] text-white">{imageNote}</span>}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-4">
        <h3 className="font-semibold transition group-hover:text-brand-600">{title}</h3>
        {subtitle && <p className="text-xs font-semibold uppercase tracking-wide text-andes-700">{subtitle}</p>}
        {text && <p className="line-clamp-3 text-sm text-muted">{text}</p>}
      </div>
    </Link>
  )
}
