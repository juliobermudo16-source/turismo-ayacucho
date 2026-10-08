import Link from 'next/link'
import { notFound } from 'next/navigation'
import { StatusBadge } from '@/components/StatusBadge'
import { can, requirePermission } from '@/lib/auth'
import { STATUS_LABELS } from '@/lib/domain'
import { createClient } from '@/lib/supabase/server'
import { deleteProvider, saveProvider, transitionProvider } from '../actions'
import { ProviderForm, TransitionForm } from '../ProviderForms'

export default async function ProviderDetailPage({ params, searchParams }: PageProps<'/admin/prestadores/[id]'>) {
  const user = await requirePermission('providers.view')
  const { id } = await params
  const sp = await searchParams
  const supabase = await createClient()
  const { data: provider } = await supabase.from('providers').select('*').eq('id', id).is('deleted_at', null).maybeSingle()
  if (!provider) notFound()

  // Historial de estados desde la auditoría (si el rol puede verla)
  const { data: history } = can(user, 'audit.view')
    ? await supabase.from('audit_logs').select('id, occurred_at, user_email, old_values, new_values')
        .eq('module', 'providers').eq('record_id', id).eq('action', 'STATUS_CHANGE').order('occurred_at', { ascending: false })
    : { data: null }

  return (
    <div className="max-w-5xl">
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">{provider.trade_name}</h1>
        <StatusBadge status={provider.status} />
        {provider.status === 'ACTIVO' && <Link href={`/prestadores/${provider.slug}`} className="text-sm text-brand-600 underline">Ver en el portal</Link>}
      </div>
      {sp.ok && <p role="status" className="mb-4 rounded-md bg-green-50 p-3 text-sm text-green-800">Cambios guardados.</p>}
      {provider.status_notes && <p className="mb-4 rounded-md bg-amber-50 p-3 text-sm text-amber-900"><strong>Observación vigente:</strong> {provider.status_notes}</p>}

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div>
          {can(user, 'providers.update') ? (
            <ProviderForm action={saveProvider.bind(null, id)} provider={provider} />
          ) : (
            <p className="rounded-xl border border-line bg-white p-5 text-sm text-muted">Su rol puede ver este prestador pero no editarlo.</p>
          )}
        </div>
        <div className="space-y-6">
          {can(user, 'providers.approve') && <TransitionForm action={transitionProvider.bind(null, id)} status={provider.status} />}
          <div className="rounded-xl border border-line bg-white p-5 text-sm">
            <h2 className="font-semibold">Flujo</h2>
            <p className="mt-2 text-muted">Registrado → En evaluación → (Observado ↺) → Aprobado → Activo → Suspendido</p>
          </div>
          {history && (
            <div className="rounded-xl border border-line bg-white p-5 text-sm">
              <h2 className="font-semibold">Historial de estados</h2>
              <ol className="mt-2 space-y-2">
                {history.length === 0 && <li className="text-muted">Sin cambios de estado.</li>}
                {history.map((h) => {
                  const o = h.old_values as Record<string, string> | null
                  const n = h.new_values as Record<string, string> | null
                  return (
                    <li key={h.id} className="border-b border-line pb-2">
                      <p>{STATUS_LABELS[o?.status ?? ''] ?? o?.status} → <strong>{STATUS_LABELS[n?.status ?? ''] ?? n?.status}</strong></p>
                      {n?.status_notes && <p className="text-muted">“{n.status_notes}”</p>}
                      <p className="text-xs text-muted">{h.user_email} · {new Date(h.occurred_at).toLocaleString('es-PE', { timeZone: 'America/Lima' })}</p>
                    </li>
                  )
                })}
              </ol>
            </div>
          )}
          {can(user, 'providers.delete') && (
            <form action={deleteProvider.bind(null, id)}><button className="btn-danger w-full">Eliminar prestador</button></form>
          )}
        </div>
      </div>
    </div>
  )
}
