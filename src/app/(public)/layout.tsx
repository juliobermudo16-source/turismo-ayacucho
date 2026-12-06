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
      <header className="sticky top-0 z-20 bg-white/95 shadow-sm backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link href="/" className="flex items-center gap-2 text-lg font-bold">
            <span aria-hidden className="inline-block h-7 w-7 rounded-md bg-gradient-to-br from-inca-rojo via-inca-oro to-andes-600" />
            <span className="text-brand-600">Turismo</span> <span className="text-andes-700">Ayacucho</span>
          </Link>
          <nav aria-label="Principal" className="flex flex-wrap gap-1 text-sm font-medium">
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
      <footer className="mt-16 bg-stone-900 text-stone-300">
        <div className="andean-stripe" aria-hidden />
        <div className="mx-auto grid max-w-6xl gap-4 px-4 py-10 text-sm sm:grid-cols-2">
          <div>
            <p className="font-semibold text-white">Plataforma Turística — Proyecto académico</p>
            <p className="mt-1 text-stone-400">Fuentes: hospedajes del Directorio de Prestadores Calificados del MINCETUR; estadísticas de la DIRCETUR Ayacucho y el MINCETUR; fotos de Wikimedia Commons con licencia libre. Los eventos marcados como “(demo)” son de ejemplo.</p>
          </div>
          <div className="sm:text-right">
            <Link href="/admin" className="font-medium text-inca-oro underline underline-offset-4 hover:text-white">
              Acceso administrativo
            </Link>
            <p className="mt-1 text-stone-400">Mapas © colaboradores de OpenStreetMap</p>
          </div>
        </div>
      </footer>
    </>
  )
}
