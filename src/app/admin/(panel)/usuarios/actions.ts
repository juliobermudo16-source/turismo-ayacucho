'use server'

import { revalidatePath } from 'next/cache'
import { requirePermission } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { dbErrorMessage, type FormState } from '@/lib/validation'

export async function changeRole(userId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const me = await requirePermission('users.manage')
  const role = String(formData.get('role') ?? '')
  if (userId === me.id) return { message: 'No puede cambiar su propio rol.' }

  const supabase = await createClient()
  const { data: exists } = await supabase.from('roles').select('code').eq('code', role).maybeSingle()
  if (!exists) return { message: 'Rol inválido.' }

  // Trigger enforce_profile_rules vuelve a exigir users.manage en la BD
  const { error } = await supabase.from('profiles').update({ role_code: role }).eq('id', userId)
  if (error) return { message: dbErrorMessage(error) }
  revalidatePath('/admin/usuarios')
  return { ok: true, message: 'Rol actualizado.' }
}
