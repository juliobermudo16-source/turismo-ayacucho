import Link from 'next/link'
import { StatusBadge } from '@/components/StatusBadge'
import { can, requirePermission } from '@/lib/auth'
import { PROVIDER_STATUSES, PROVIDER_TYPES, STATUS_LABELS } from '@/lib/domain'
import { createClient } from '@/lib/supabase/server'

export default async function AdminProvidersPage({ searchParams }: PageProps<'/admin/prestadores'>) {
  const user = await requirePermission('providers.view')
  const sp = await searchParams
  const status = typeof sp.estado === 'string' ? sp.estado : ''
  const type = typeof sp.tipo === 'string' ? sp.tipo : ''

  const supabase = await createClient()
  let query = supabase.from('providers').select('id, trade_name, type, status, district, ruc, updated_at').is('deleted_at', null).order('updated_at', { ascending: false })
  if (status) query = query.eq('status', status)
  if (type) query = query.eq('type', type)
  const { data: rows } = await query

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Prestadores turísticos</h1>
        {can(user, 'providers.create') && <Link href="/admin/prestadores/nuevo" className="btn-primary">Registrar prestador</Link>}
      </div>
      {sp.ok && <p role="status" className="mt-4 rounded-md bg-green-50 p-3 text-sm text-green-800">Prestador {String(sp.ok)}.</p>}
      <form className="mt-4 flex flex-wrap gap-2">
        <select name="tipo" defaultValue={type} className="field max-w-52" aria-label="Tipo">
          <option value="">Todos los tipos</option>
          {Object.entries(PROVIDER_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select name="estado" defaultValue={status} className="field max-w-48" aria-label="Estado">
          <option value="">Todos los estados</option>
          {PROVIDER_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
        </select>
        <button className="btn-secondary">Filtrar</button>
      </form>
      <div className="mt-4 overflow-x-auto rounded-xl border border-line bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-stone-100 text-xs uppercase text-muted">
            <tr><th className="p-3">Nombre</th><th className="p-3">Tipo</th><th className="p-3">RUC</th><th className="p-3">Distrito</th><th className="p-3">Estado</th><th className="p-3"><span className="sr-only">Acciones</span></th></tr>
          </thead>
          <tbody>
            {(rows ?? []).map((r) => (
              <tr key={r.id} className="border-t border-line">
                <td className="p-3 font-medium">{r.trade_name}</td>
                <td className="p-3">{PROVIDER_TYPES[r.type as keyof typeof PROVIDER_TYPES]}</td>
                <td className="p-3 font-mono text-xs">{r.ruc ?? '—'}</td>
                <td className="p-3">{r.district}</td>
                <td className="p-3"><StatusBadge status={r.status} /></td>
                <td className="p-3 text-right"><Link href={`/admin/prestadores/${r.id}`} className="text-brand-600 hover:underline">Gestionar</Link></td>
              </tr>
            ))}
            {rows?.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-muted">Sin resultados.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  )
}
