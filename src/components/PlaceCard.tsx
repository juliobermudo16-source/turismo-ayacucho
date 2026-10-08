import Image from 'next/image'
import Link from 'next/link'

export function PlaceCard({
  href,
  title,
  subtitle,
  text,
  image,
  badge,
}: {
  href: string
  title: string
  subtitle?: string | null
  text?: string | null
  image?: string | null
  badge?: string | null
}) {
  return (
    <Link href={href} className="group flex flex-col overflow-hidden rounded-xl border border-line bg-white shadow-sm transition hover:shadow-md">
      <div className="relative aspect-[16/10] bg-gradient-to-br from-brand-100 to-amber-50">
        {image ? (
          <Image src={image} alt="" fill sizes="(max-width: 640px) 100vw, 33vw" className="object-cover" />
        ) : (
          <span aria-hidden className="absolute inset-0 flex items-center justify-center text-4xl text-brand-500/40">
            ⛰
          </span>
        )}
        {badge && <span className="absolute left-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-xs font-semibold">{badge}</span>}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-4">
        <h3 className="font-semibold group-hover:text-brand-600">{title}</h3>
        {subtitle && <p className="text-xs uppercase tracking-wide text-muted">{subtitle}</p>}
        {text && <p className="line-clamp-3 text-sm text-muted">{text}</p>}
      </div>
    </Link>
  )
}
