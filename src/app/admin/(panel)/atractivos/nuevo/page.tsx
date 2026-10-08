import { can, requirePermission } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { saveAttraction } from '../actions'
import { AttractionForm } from '../AttractionForm'

export default async function NewAttractionPage() {
  const user = await requirePermission('attractions.create')
  const supabase = await createClient()
  const { data: categories } = await supabase.from('categories').select('id, name').eq('scope', 'ATTRACTION').order('name')
  return (
    <div className="max-w-4xl">
      <h1 className="mb-6 text-2xl font-bold">Nuevo atractivo</h1>
      <AttractionForm action={saveAttraction.bind(null, null)} categories={categories ?? []} canPublish={can(user, 'attractions.publish')} />
    </div>
  )
}
