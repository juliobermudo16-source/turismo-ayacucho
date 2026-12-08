import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Icono } from '@/components/admin/Icono'
import { StatusBadge } from '@/components/StatusBadge'
import { can, requirePermission } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { deleteAttraction, saveAttraction } from '../actions'
import { AttractionForm } from '../AttractionForm'

export default async function EditAttractionPage({ params }: PageProps<'/admin/atractivos/[id]'>) {
  const user = await requirePermission('attractions.update')
  const { id } = await params
  const supabase = await createClient()
  const [{ data: attraction }, { data: categories }] = await Promise.all([
    supabase.from('attractions').select('*').eq('id', id).is('deleted_at', null).maybeSingle(),
    supabase.from('categories').select('id, name').eq('scope', 'ATTRACTION').order('name'),
  ])
  if (!attraction) notFound()

  return (
    <div className="space-y-6">
      <header>
        <nav aria-label="Ruta" className="flex items-center gap-1.5 text-xs font-semibold text-muted">
          <Link href="/admin/atractivos" className="hover:text-brand-600">Atractivos</Link>
          <Icono nombre="flecha" className="h-3 w-3" />
          <span className="text-brand-600" aria-current="page">Editar</span>
        </nav>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="font-display text-3xl font-bold text-ink sm:text-4xl">{attraction.name}</h1>
          <StatusBadge status={attraction.status} />
        </div>
        <p className="mt-1 text-sm text-muted">
          Última actualización: {new Date(attraction.updated_at).toLocaleString('es-PE', { timeZone: 'America/Lima', dateStyle: 'long', timeStyle: 'short' })}
          {attraction.status === 'PUBLICADO' && (
            <> · <Link href={`/atractivos/${attraction.slug}`} className="inline-flex items-center gap-1 font-semibold text-brand-600 hover:underline"><Icono nombre="ojo" className="h-3.5 w-3.5" />Ver en el portal</Link></>
          )}
        </p>
      </header>
      <AttractionForm action={saveAttraction.bind(null, id)} attraction={attraction} categories={categories ?? []} canPublish={can(user, 'attractions.publish')} />
      {can(user, 'attractions.delete') && (
        <form action={deleteAttraction.bind(null, id)} className="rounded-2xl border border-red-200 bg-red-50/50 p-5">
          <h2 className="font-semibold text-red-800">Eliminar atractivo</h2>
          <p className="mb-3 mt-1 text-sm text-muted">Eliminación lógica: el registro se oculta del portal y queda en la auditoría.</p>
          <button className="btn-danger">Eliminar atractivo</button>
        </form>
      )}
    </div>
  )
}
