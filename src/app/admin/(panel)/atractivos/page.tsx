import Link from 'next/link'
import { StatusBadge } from '@/components/StatusBadge'
import { can, requirePermission } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { ATTRACTION_STATUSES, STATUS_LABELS } from '@/lib/domain'

export default async function AdminAttractionsPage({ searchParams }: PageProps<'/admin/atractivos'>) {
  const user = await requirePermission('attractions.view')
  const sp = await searchParams
  const status = typeof sp.estado === 'string' ? sp.estado : ''
  const q = typeof sp.q === 'string' ? sp.q : ''

  const supabase = await createClient()
  let query = supabase.from('attractions').select('id, name, slug, status, district, updated_at, categories(name)').is('deleted_at', null).order('updated_at', { ascending: false })
  if (status) query = query.eq('status', status)
  if (q) query = query.ilike('name', `%${q.replace(/[%_,()]/g, '')}%`)
  const { data: rows } = await query

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Atractivos turísticos</h1>
        {can(user, 'attractions.create') && <Link href="/admin/atractivos/nuevo" className="btn-primary">Nuevo atractivo</Link>}
      </div>
      {sp.ok && <p role="status" className="mt-4 rounded-md bg-green-50 p-3 text-sm text-green-800">Atractivo {String(sp.ok)} correctamente.</p>}
      <form className="mt-4 flex flex-wrap gap-2">
        <input name="q" defaultValue={q} placeholder="Buscar…" className="field max-w-xs" aria-label="Buscar" />
        <select name="estado" defaultValue={status} className="field max-w-48" aria-label="Estado">
          <option value="">Todos los estados</option>
          {ATTRACTION_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
        </select>
        <button className="btn-secondary">Filtrar</button>
      </form>
      <div className="mt-4 overflow-x-auto rounded-xl border border-line bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-stone-100 text-xs uppercase text-muted">
            <tr><th className="p-3">Nombre</th><th className="p-3">Categoría</th><th className="p-3">Distrito</th><th className="p-3">Estado</th><th className="p-3">Actualizado</th><th className="p-3"><span className="sr-only">Acciones</span></th></tr>
          </thead>
          <tbody>
            {(rows ?? []).map((r) => (
              <tr key={r.id} className="border-t border-line">
                <td className="p-3 font-medium">{r.name}</td>
                <td className="p-3">{r.categories?.name}</td>
                <td className="p-3">{r.district}</td>
                <td className="p-3"><StatusBadge status={r.status} /></td>
                <td className="p-3 text-muted">{new Date(r.updated_at).toLocaleString('es-PE', { timeZone: 'America/Lima' })}</td>
                <td className="p-3 text-right">
                  {can(user, 'attractions.update') && <Link href={`/admin/atractivos/${r.id}`} className="text-brand-600 hover:underline">Editar</Link>}
                </td>
              </tr>
            ))}
            {rows?.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-muted">Sin resultados.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  )
}
