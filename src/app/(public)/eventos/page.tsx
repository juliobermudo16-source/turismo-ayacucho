import type { Metadata } from 'next'
import Link from 'next/link'
import { EVENT_CATEGORIES } from '@/lib/domain'
import { formatDateRange, listEvents } from '@/lib/public-data'
import { StatusBadge } from '@/components/StatusBadge'

export const metadata: Metadata = {
  title: 'Agenda de eventos turísticos y culturales',
  description: 'Festividades, ferias, festivales y eventos culturales, deportivos, gastronómicos y artesanales.',
  alternates: { canonical: '/eventos' },
}

export default async function EventsPage({ searchParams }: PageProps<'/eventos'>) {
  const sp = await searchParams
  const category = typeof sp.categoria === 'string' && sp.categoria in EVENT_CATEGORIES ? sp.categoria : ''
  const events = await listEvents({ category: category || undefined })

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-3xl font-bold">Agenda de eventos</h1>
      <nav aria-label="Categorías" className="mt-4 flex flex-wrap gap-2 text-sm">
        <Link href="/eventos" className={!category ? 'btn-primary' : 'btn-secondary'}>Todos</Link>
        {Object.entries(EVENT_CATEGORIES).map(([k, v]) => (
          <Link key={k} href={`/eventos?categoria=${k}`} className={category === k ? 'btn-primary' : 'btn-secondary'}>{v}</Link>
        ))}
      </nav>
      <ul className="mt-6 space-y-4">
        {events.length === 0 && <li className="text-muted">No hay eventos en esta categoría.</li>}
        {events.map((e) => (
          <li key={e.id}>
            <Link href={`/eventos/${e.slug}`} className="flex flex-col gap-1 rounded-xl border border-line bg-white p-5 hover:shadow-md">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase text-andes-700">{EVENT_CATEGORIES[e.category as keyof typeof EVENT_CATEGORIES]}</span>
                {e.status === 'FINALIZADO' && <StatusBadge status={e.status} />}
              </div>
              <span className="text-lg font-semibold">{e.title}</span>
              <span className="text-sm text-muted">{formatDateRange(e.starts_at, e.ends_at)}{e.venue && ` · ${e.venue}`}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
