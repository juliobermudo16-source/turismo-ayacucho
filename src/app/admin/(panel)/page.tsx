import Link from 'next/link'
import { getCurrentUser, can } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { MONTHS } from '@/lib/domain'

type CountFilter = { status?: string | string[]; types?: string[]; fromDate?: string }

/** Conteo con RLS: cada rol solo cuenta lo que puede ver. */
async function count(table: 'attractions' | 'providers' | 'events', f: CountFilter = {}) {
  const supabase = await createClient()
  let q = supabase.from(table).select('id', { count: 'exact', head: true }).is('deleted_at', null)
  if (typeof f.status === 'string') q = q.eq('status', f.status)
  if (Array.isArray(f.status)) q = q.in('status', f.status)
  if (f.types) q = q.in('type', f.types)
  if (f.fromDate) q = q.gte('starts_at', f.fromDate)
  const { count } = await q
  return count ?? 0
}

export default async function DashboardPage({ searchParams }: PageProps<'/admin'>) {
  const user = (await getCurrentUser())!
  const sp = await searchParams
  const supabase = await createClient()

  const [attractions, published, providers, active, pending, lodging, food, agencies, guides, events, upcoming, statsRes] = await Promise.all([
    can(user, 'attractions.view') ? count('attractions') : null,
    count('attractions', { status: 'PUBLICADO' }),
    can(user, 'providers.view') ? count('providers') : null,
    count('providers', { status: 'ACTIVO' }),
    can(user, 'providers.view') ? count('providers', { status: ['REGISTRADO', 'EN_EVALUACION', 'OBSERVADO'] }) : null,
    count('providers', { status: 'ACTIVO', types: ['HOTEL', 'HOSTAL', 'ALOJAMIENTO'] }),
    count('providers', { status: 'ACTIVO', types: ['RESTAURANTE'] }),
    count('providers', { status: 'ACTIVO', types: ['AGENCIA', 'OPERADOR'] }),
    count('providers', { status: 'ACTIVO', types: ['GUIA'] }),
    count('events'),
    count('events', { status: 'PUBLICADO', fromDate: new Date().toISOString() }),
    supabase.from('visitor_stats').select('year, month, national_visitors, foreign_visitors').order('year').order('month'),
  ])
  const stats = statsRes.data ?? []
  const maxVisitors = Math.max(1, ...stats.map((s) => s.national_visitors + s.foreign_visitors))
  const totalNational = stats.reduce((a, s) => a + s.national_visitors, 0)
  const totalForeign = stats.reduce((a, s) => a + s.foreign_visitors, 0)

  const cards: [string, number | null, string?][] = [
    ['Turistas (año, demo)', totalNational + totalForeign],
    ['Atractivos', attractions, `${published} publicados`],
    ['Prestadores', providers, `${active} activos`],
    ['Solicitudes por evaluar', pending],
    ['Alojamientos activos', lodging],
    ['Restaurantes activos', food],
    ['Agencias/operadores', agencies],
    ['Guías', guides],
    ['Eventos', events, `${upcoming} próximos`],
  ]

  return (
    <div>
      <h1 className="text-2xl font-bold">Dashboard</h1>
      <p className="text-sm text-muted">Bienvenido, {user.fullName || user.email}.</p>
      {sp.denied && (
        <p role="alert" className="mt-4 rounded-md bg-amber-50 p-3 text-sm text-amber-900">
          No tiene el permiso <code>{String(sp.denied)}</code> para acceder a esa sección.
        </p>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.filter(([, v]) => v !== null).map(([label, value, extra]) => (
          <div key={label} className="rounded-xl border border-line bg-white p-5">
            <p className="text-sm text-muted">{label}</p>
            <p className="mt-1 text-3xl font-bold">{value!.toLocaleString('es-PE')}</p>
            {extra && <p className="text-xs text-muted">{extra}</p>}
          </div>
        ))}
      </div>

      <section className="mt-8 rounded-xl border border-line bg-white p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-semibold">Visitantes por mes — {stats[0]?.year ?? ''}</h2>
          <p className="text-xs font-semibold text-amber-700">Datos de demostración (no oficiales)</p>
        </div>
        <div className="mt-2 flex gap-4 text-xs">
          <span className="flex items-center gap-1"><span className="h-3 w-3 rounded-sm bg-brand-500" /> Nacionales: {totalNational.toLocaleString('es-PE')}</span>
          <span className="flex items-center gap-1"><span className="h-3 w-3 rounded-sm bg-andes-600" /> Extranjeros: {totalForeign.toLocaleString('es-PE')}</span>
        </div>
        <div className="mt-4 flex h-56 items-end gap-2" role="img" aria-label="Gráfico de barras de visitantes nacionales y extranjeros por mes">
          {stats.map((s) => (
            <div key={`${s.year}-${s.month}`} className="flex flex-1 flex-col items-center gap-1">
              <div className="flex w-full flex-col justify-end" style={{ height: '200px' }}>
                <div className="w-full rounded-t bg-andes-600" style={{ height: `${(s.foreign_visitors / maxVisitors) * 200}px` }} title={`Extranjeros: ${s.foreign_visitors}`} />
                <div className="w-full bg-brand-500" style={{ height: `${(s.national_visitors / maxVisitors) * 200}px` }} title={`Nacionales: ${s.national_visitors}`} />
              </div>
              <span className="text-xs text-muted">{MONTHS[s.month - 1]}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="mt-6 flex flex-wrap gap-3">
        {can(user, 'attractions.create') && <Link href="/admin/atractivos/nuevo" className="btn-primary">Nuevo atractivo</Link>}
        {can(user, 'providers.create') && <Link href="/admin/prestadores/nuevo" className="btn-secondary">Registrar prestador</Link>}
        {can(user, 'events.create') && <Link href="/admin/eventos/nuevo" className="btn-secondary">Nuevo evento</Link>}
        <Link href="/mapa" className="btn-secondary">Ver mapa público</Link>
      </div>
    </div>
  )
}
