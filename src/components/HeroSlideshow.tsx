import Image from 'next/image'

export type HeroSlide = { src: string; alt: string }

/** Fondo animado con fotos reales de atractivos publicados (CSS, sin JavaScript). */
export function HeroSlideshow({ slides }: { slides: HeroSlide[] }) {
  const cycle = slides.length * 5
  return (
    <div aria-hidden className="absolute inset-0 overflow-hidden bg-gradient-to-br from-brand-600 via-brand-500 to-amber-500">
      {slides.map((s, i) => (
        <div
          key={s.src}
          className="hero-slide absolute inset-0"
          style={{ animationDelay: `${i * 5}s`, animationDuration: `${cycle}s` }}
        >
          <Image src={s.src} alt={s.alt} fill priority={i === 0} sizes="100vw" className="object-cover" />
        </div>
      ))}
      <div className="absolute inset-0 bg-gradient-to-r from-stone-950/85 via-stone-950/55 to-stone-950/20" />
    </div>
  )
}
