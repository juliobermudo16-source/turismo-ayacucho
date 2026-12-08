'use server'

import { redirect } from 'next/navigation'
import { mensajeErrorNuevaContrasena } from '@/lib/auth-errores'
import { errorContrasena } from '@/lib/contrasena'
import { createClient } from '@/lib/supabase/server'

export type PasswordState = { error?: string }

export async function setNewPassword(_prev: PasswordState, formData: FormData): Promise<PasswordState> {
  const password = String(formData.get('password') ?? '')
  const confirm = String(formData.get('confirm') ?? '')

  const invalida = errorContrasena(password, confirm)
  if (invalida) return { error: invalida }

  const supabase = await createClient()
  const { error } = await supabase.auth.updateUser({ password })
  if (error) return { error: mensajeErrorNuevaContrasena(error) }

  redirect('/admin?ok=contrasena')
}
