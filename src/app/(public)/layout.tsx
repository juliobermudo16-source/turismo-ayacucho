import Link from 'next/link'

const NAV = [
  { href: '/atractivos', label: 'Qué visitar' },
  { href: '/prestadores?tipo=alojamiento', label: 'Dónde dormir' },
  { href: '/prestadores?tipo=restaurante', label: 'Dónde comer' },
  { href: '/eventos', label: 'Eventos' },
  { href: '/mapa', label: 'Mapa' },
  { href: '/planificador', label: 'Planificador' },
]

export default function PublicLayout({ children }: LayoutProps<'/'>) {
  return (
    <>
      <a href="#contenido" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:bg-white focus:p-2">
        Saltar al contenido
      </a>
      <header className="sticky top-0 z-20 border-b border-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link href="/" className="text-lg font-bold text-brand-600">
            Turismo <span className="text-andes-700">Ayacucho</span>
          </Link>
          <nav aria-label="Principal" className="flex flex-wrap gap-x-4 gap-y-1 text-sm font-medium">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className="hover:text-brand-600">
                {n.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main id="contenido" className="flex-1">
        {children}
      </main>
      <footer className="mt-16 border-t border-line bg-white">
        <div className="mx-auto grid max-w-6xl gap-4 px-4 py-8 text-sm text-muted sm:grid-cols-2">
          <div>
            <p className="font-semibold text-ink">Plataforma Turística — Proyecto académico</p>
            <p>Los prestadores, eventos y estadísticas marcados como “(demo)” son ficticios.</p>
          </div>
          <div className="sm:text-right">
            <Link href="/admin" className="underline">
              Acceso administrativo
            </Link>
            <p>Mapas © colaboradores de OpenStreetMap</p>
          </div>
        </div>
      </footer>
    </>
  )
}
