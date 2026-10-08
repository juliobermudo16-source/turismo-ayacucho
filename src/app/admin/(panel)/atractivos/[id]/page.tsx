import Link from 'next/link'
import { notFound } from 'next/navigation'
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
    <div className="max-w-4xl">
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">{attraction.name}</h1>
        <StatusBadge status={attraction.status} />
        {attraction.status === 'PUBLICADO' && <Link href={`/atractivos/${attraction.slug}`} className="text-sm text-brand-600 underline">Ver en el portal</Link>}
      </div>
      <AttractionForm action={saveAttraction.bind(null, id)} attraction={attraction} categories={categories ?? []} canPublish={can(user, 'attractions.publish')} />
      {can(user, 'attractions.delete') && (
        <form action={deleteAttraction.bind(null, id)} className="mt-10 border-t border-line pt-6">
          <p className="mb-2 text-sm text-muted">Eliminación lógica: el registro se oculta y queda en la auditoría.</p>
          <button className="btn-danger">Eliminar atractivo</button>
        </form>
      )}
    </div>
  )
}
