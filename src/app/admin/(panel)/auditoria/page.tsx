import Link from 'next/link'
import { requirePermission } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

const PAGE_SIZE = 50
const MODULES = ['attractions', 'providers', 'events', 'profiles']
const ACTIONS = ['INSERT', 'UPDATE', 'STATUS_CHANGE', 'DELETE']

export default async function AuditPage({ searchParams }: PageProps<'/admin/auditoria'>) {
  await requirePermission('audit.view')
  const sp = await searchParams
  const mod = typeof sp.modulo === 'string' && MODULES.includes(sp.modulo) ? sp.modulo : ''
  const action = typeof sp.accion === 'string' && ACTIONS.includes(sp.accion) ? sp.accion : ''
  const page = Math.max(1, Number(sp.pagina) || 1)

  const supabase = await createClient()
  let query = supabase.from('audit_logs').select('*', { count: 'exact' }).order('occurred_at', { ascending: false }).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1)
  if (mod) query = query.eq('module', mod)
  if (action) query = query.eq('action', action)
  const { data: rows, count } = await query
  const pages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE))
  const qs = (p: number) => `?${new URLSearchParams({ ...(mod && { modulo: mod }), ...(action && { accion: action }), pagina: String(p) })}`

  return (
    <div>
      <h1 className="text-2xl font-bold">Auditoría</h1>
      <p className="text-sm text-muted">Registro de solo inserción generado por triggers de base de datos. No puede editarse ni eliminarse.</p>
      <form className="mt-4 flex flex-wrap gap-2">
        <select name="modulo" defaultValue={mod} className="field max-w-48" aria-label="Módulo">
          <option value="">Todos los módulos</option>
          {MODULES.map((m) => <option key={m}>{m}</option>)}
        </select>
        <select name="accion" defaultValue={action} className="field max-w-48" aria-label="Acción">
          <option value="">Todas las acciones</option>
          {ACTIONS.map((a) => <option key={a}>{a}</option>)}
        </select>
        <button className="btn-secondary">Filtrar</button>
      </form>
      <div className="mt-4 overflow-x-auto rounded-xl border border-line bg-white">
        <table className="w-full text-left text-xs">
          <thead className="bg-stone-100 uppercase text-muted">
            <tr><th className="p-2">Fecha</th><th className="p-2">Usuario</th><th className="p-2">Acción</th><th className="p-2">Módulo</th><th className="p-2">Registro</th><th className="p-2">Cambios</th><th className="p-2">IP</th></tr>
          </thead>
          <tbody>
            {(rows ?? []).map((r) => (
              <tr key={r.id} className="border-t border-line align-top">
                <td className="whitespace-nowrap p-2">{new Date(r.occurred_at).toLocaleString('es-PE', { timeZone: 'America/Lima' })}</td>
                <td className="p-2">{r.user_email ?? 'sistema'}</td>
                <td className="p-2 font-semibold">{r.action}</td>
                <td className="p-2">{r.module}</td>
                <td className="p-2 font-mono">{r.record_id?.slice(0, 8)}</td>
                <td className="max-w-md p-2">
                  <details>
                    <summary className="cursor-pointer text-brand-600">{Object.keys((r.new_values ?? r.old_values ?? {}) as object).length} campo(s)</summary>
                    <div className="mt-1 grid gap-1 sm:grid-cols-2">
                      <pre className="overflow-auto rounded bg-red-50 p-2">{JSON.stringify(r.action === 'INSERT' ? null : r.old_values, null, 1)}</pre>
                      <pre className="overflow-auto rounded bg-green-50 p-2">{JSON.stringify(r.new_values, null, 1)}</pre>
                    </div>
                  </details>
                </td>
                <td className="p-2 font-mono">{r.ip || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <nav className="mt-4 flex items-center gap-3 text-sm" aria-label="Paginación">
        {page > 1 && <Link href={qs(page - 1)} className="btn-secondary">Anterior</Link>}
        <span>Página {page} de {pages} · {count} registros</span>
        {page < pages && <Link href={qs(page + 1)} className="btn-secondary">Siguiente</Link>}
      </nav>
    </div>
  )
}
