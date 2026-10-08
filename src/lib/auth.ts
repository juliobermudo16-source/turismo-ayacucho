import 'server-only'
import { cache } from 'react'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export type CurrentUser = {
  id: string
  email: string
  fullName: string
  role: string
  permissions: string[]
}

/** Capa de acceso a datos (DAL): usuario actual + permisos efectivos, una vez por request. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createClient()
  const { data: claims } = await supabase.auth.getClaims()
  const userId = claims?.claims?.sub
  if (!userId) return null

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, role_code')
    .eq('id', userId)
    .single()
  if (!profile) return null

  const { data: perms } = await supabase
    .from('role_permissions')
    .select('permission_code')
    .eq('role_code', profile.role_code)

  return {
    id: userId,
    email: String(claims.claims.email ?? ''),
    fullName: profile.full_name ?? '',
    role: profile.role_code,
    permissions: (perms ?? []).map((p) => p.permission_code),
  }
})

export function can(user: CurrentUser | null, permission: string): boolean {
  return Boolean(user?.permissions.includes(permission))
}

/** Exige sesión y permiso; si falta, redirige. Usar en páginas y acciones del panel. */
export async function requirePermission(permission: string): Promise<CurrentUser> {
  const user = await getCurrentUser()
  if (!user) redirect('/admin/login')
  if (!can(user, permission)) redirect('/admin?denied=' + encodeURIComponent(permission))
  return user
}
