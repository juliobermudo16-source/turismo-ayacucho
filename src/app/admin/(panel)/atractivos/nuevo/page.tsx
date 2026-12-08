import Link from 'next/link'
import { Icono } from '@/components/admin/Icono'
import { can, requirePermission } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { saveAttraction } from '../actions'
import { AttractionForm } from '../AttractionForm'

export default async function NewAttractionPage() {
  const user = await requirePermission('attractions.create')
  const supabase = await createClient()
  const { data: categories } = await supabase.from('categories').select('id, name').eq('scope', 'ATTRACTION').order('name')
  return (
    <div className="space-y-6">
      <header>
        <nav aria-label="Ruta" className="flex items-center gap-1.5 text-xs font-semibold text-muted">
          <Link href="/admin/atractivos" className="hover:text-brand-600">Atractivos</Link>
          <Icono nombre="flecha" className="h-3 w-3" />
          <span className="text-brand-600" aria-current="page">Nuevo atractivo</span>
        </nav>
        <h1 className="mt-2 font-display text-3xl font-bold text-ink sm:text-4xl">Registrar nuevo atractivo</h1>
        <p className="mt-1 text-sm text-muted">Los campos con <span className="text-red-700">*</span> son obligatorios. Puedes guardarlo como borrador y completarlo después.</p>
      </header>
      <AttractionForm action={saveAttraction.bind(null, null)} categories={categories ?? []} canPublish={can(user, 'attractions.publish')} />
    </div>
  )
}
