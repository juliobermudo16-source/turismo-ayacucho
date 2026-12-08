'use server'

import { redirect } from 'next/navigation'
import { mensajeErrorNuevaContrasena } from '@/lib/auth-errores'
import { createClient } from '@/lib/supabase/server'

export type PasswordState = { error?: string }

export async function setNewPassword(_prev: PasswordState, formData: FormData): Promise<PasswordState> {
  const password = String(formData.get('password') ?? '')
  const confirm = String(formData.get('confirm') ?? '')

  if (password.length < 12) return { error: 'La contraseña debe tener al menos 12 caracteres.' }
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password) || !/[^A-Za-z0-9]/.test(password)) {
    return { error: 'Incluye mayúsculas, minúsculas, números y al menos un símbolo.' }
  }
  if (password !== confirm) return { error: 'Las contraseñas no coinciden.' }

  const supabase = await createClient()
  const { error } = await supabase.auth.updateUser({ password })
  if (error) return { error: mensajeErrorNuevaContrasena(error) }

  redirect('/admin?ok=contrasena')
}
