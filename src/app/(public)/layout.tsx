import Link from 'next/link'
import { AsistenteTuristico } from '@/components/AsistenteTuristico'

const NAV = [
  { href: '/atractivos', label: 'Qué visitar' },
  { href: '/prestadores?tipo=alojamiento', label: 'Dónde dormir' },
  { href: '/prestadores?tipo=restaurante', label: 'Dónde comer' },
  { href: '/eventos', label: 'Eventos' },
  { href: '/mapa', label: 'Mapa' },
  { href: '/planificador', label: 'Planificador' },
]

function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2">
      <svg aria-hidden viewBox="0 0 32 32" className="h-7 w-7">
        <path d="M4 26 L12 12 L17 19 L21 14 L28 26 Z" fill="#c2410c" />
        <circle cx="23" cy="8" r="3.5" fill="#eab308" />
        <rect x="4" y="27" width="24" height="2" rx="1" fill="#166534" />
      </svg>
      <span className="font-display text-xl font-semibold text-brand-600">Turismo Ayacucho</span>
    </Link>
  )
}

export default function PublicLayout({ children }: LayoutProps<'/'>) {
  return (
    <>
      <a href="#contenido" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:bg-white focus:p-2">
        Saltar al contenido
      </a>
      <header className="sticky top-0 z-30 border-b border-line/60 bg-paper/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Logo />
          <nav aria-label="Principal" className="flex flex-wrap gap-1 text-sm font-medium text-ink/80">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className="rounded-full px-3 py-1.5 transition hover:bg-brand-50 hover:text-brand-700">
                {n.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="andean-stripe" aria-hidden />
      </header>
      <main id="contenido" className="flex-1">
        {children}
      </main>
      <footer className="mt-16 bg-[#33302a] text-stone-300">
        <div className="andean-stripe" aria-hidden />
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 text-sm md:grid-cols-[1.2fr_1fr]">
          <div>
            <p className="font-display text-xl font-semibold text-white">Turismo Ayacucho</p>
            <p className="mt-2 max-w-sm text-stone-400">
              Plataforma turística de la región Ayacucho. Proyecto académico con información verificada de atractivos, hospedajes y estadísticas.
            </p>
            <p className="mt-3 text-xs text-stone-400">
              Fuentes: hospedajes del Directorio de Prestadores Calificados del MINCETUR; estadísticas de la DIRCETUR Ayacucho y el MINCETUR;
              fotos de Wikimedia Commons con licencia libre. Los eventos marcados como “(demo)” son de ejemplo.
            </p>
          </div>
          <div className="flex flex-col gap-4 md:items-end">
            <nav aria-label="Pie de página" className="flex flex-wrap gap-x-5 gap-y-2 font-medium text-stone-200">
              {NAV.map((n) => (
                <Link key={n.href} href={n.href} className="hover:text-white hover:underline">{n.label}</Link>
              ))}
            </nav>
            <p className="text-xs text-stone-400">Mapas © colaboradores de OpenStreetMap</p>
            <Link href="/admin" className="text-xs font-medium text-inca-oro underline underline-offset-4 hover:text-white">
              Acceso administrativo
            </Link>
          </div>
        </div>
      </footer>
      <AsistenteTuristico />
    </>
  )
}
