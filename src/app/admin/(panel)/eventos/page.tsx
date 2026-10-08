import Link from 'next/link'
import { StatusBadge } from '@/components/StatusBadge'
import { can, requirePermission } from '@/lib/auth'
import { EVENT_CATEGORIES } from '@/lib/domain'
import { formatDateRange } from '@/lib/public-data'
import { createClient } from '@/lib/supabase/server'

export default async function AdminEventsPage({ searchParams }: PageProps<'/admin/eventos'>) {
  const user = await requirePermission('events.view')
  const sp = await searchParams
  const supabase = await createClient()
  const { data: rows } = await supabase.from('events').select('id, title, category, status, starts_at, ends_at, venue').is('deleted_at', null).order('starts_at', { ascending: false })

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Eventos</h1>
        {can(user, 'events.create') && <Link href="/admin/eventos/nuevo" className="btn-primary">Nuevo evento</Link>}
      </div>
      {sp.ok && <p role="status" className="mt-4 rounded-md bg-green-50 p-3 text-sm text-green-800">Evento {String(sp.ok)}.</p>}
      <div className="mt-4 overflow-x-auto rounded-xl border border-line bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-stone-100 text-xs uppercase text-muted">
            <tr><th className="p-3">Evento</th><th className="p-3">Categoría</th><th className="p-3">Fecha</th><th className="p-3">Estado</th><th className="p-3"><span className="sr-only">Acciones</span></th></tr>
          </thead>
          <tbody>
            {(rows ?? []).map((r) => (
              <tr key={r.id} className="border-t border-line">
                <td className="p-3 font-medium">{r.title}<p className="text-xs text-muted">{r.venue}</p></td>
                <td className="p-3">{EVENT_CATEGORIES[r.category as keyof typeof EVENT_CATEGORIES]}</td>
                <td className="p-3">{formatDateRange(r.starts_at, r.ends_at)}</td>
                <td className="p-3"><StatusBadge status={r.status} /></td>
                <td className="p-3 text-right">{can(user, 'events.update') && <Link href={`/admin/eventos/${r.id}`} className="text-brand-600 hover:underline">Editar</Link>}</td>
              </tr>
            ))}
            {rows?.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-muted">Sin eventos.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  )
}
