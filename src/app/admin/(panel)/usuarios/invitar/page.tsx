import Link from 'next/link'
import { requirePermission } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { InviteForm } from './InviteForm'

export default async function InvitePage() {
  await requirePermission('users.manage')
  const supabase = await createClient()
  const { data: roles } = await supabase.from('roles').select('code, name').order('name')

  return (
    <div className="max-w-lg">
      <Link href="/admin/usuarios" className="text-sm text-brand-600 hover:underline">← Volver a usuarios</Link>
      <h1 className="mt-2 text-2xl font-bold">Invitar usuario</h1>
      <p className="mt-1 text-sm text-muted">
        La persona recibe un correo para crear su contraseña. El rol define lo que puede hacer en el panel.
      </p>
      <div className="mt-6 rounded-xl border border-line bg-white p-6">
        <InviteForm roles={roles ?? []} />
      </div>
    </div>
  )
}
