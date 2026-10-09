'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { requirePermission } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'

export type InviteState = { ok?: boolean; error?: string }

/** Invita a una persona por correo y le asigna un rol interno. Solo quien tiene users.manage. */
export async function inviteUser(_prev: InviteState, formData: FormData): Promise<InviteState> {
  await requirePermission('users.manage')

  const parsed = z
    .object({ email: z.email('Correo inválido'), role: z.string().min(1, 'Elige un rol') })
    .safeParse({ email: String(formData.get('email') ?? '').trim().toLowerCase(), role: String(formData.get('role') ?? '') })
  if (!parsed.success) return { error: 'Revisa el correo y el rol.' }
  const { email, role } = parsed.data

  // SUPER_ADMIN no se asigna por invitación: evita crear más administradores de forma accidental
  if (role === 'SUPER_ADMIN') return { error: 'SUPER_ADMIN solo se asigna desde la base de datos.' }

  const supabase = await createClient()
  const { data: roleRow } = await supabase.from('roles').select('code').eq('code', role).maybeSingle()
  if (!roleRow) return { error: 'Rol inválido.' }

  const site = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'
  const admin = createAdminClient()
  const { data, error } = await admin.auth.admin.inviteUserByEmail(email, {
    redirectTo: `${site}/auth/confirm?next=/admin/nueva-contrasena`,
  })
  if (error || !data.user) return { error: 'No se pudo enviar la invitación. Revisa si el correo ya tiene cuenta.' }

  // El perfil se crea con un trigger al registrar el usuario; aquí se le asigna el rol
  const { error: roleError } = await admin.from('profiles').update({ role_code: role }).eq('id', data.user.id)
  if (roleError) return { error: 'La invitación se envió, pero no se pudo asignar el rol. Asígnalo desde la lista de usuarios.' }

  revalidatePath('/admin/usuarios')
  return { ok: true }
}
