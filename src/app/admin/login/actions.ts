'use server'

import { redirect } from 'next/navigation'
import { z } from 'zod'
import { mensajeErrorAcceso } from '@/lib/auth-errores'
import { createClient } from '@/lib/supabase/server'
import type { FormState } from '@/lib/validation'

const loginSchema = z.object({
  email: z.email('Correo inválido'),
  password: z.string().min(1, 'Ingrese su contraseña'),
  next: z.string().optional(),
})

export async function signIn(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
    next: formData.get('next') ?? undefined,
  })
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors }

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({ email: parsed.data.email, password: parsed.data.password })
  // No revela si el correo existe; sí avisa si Supabase está limitando los intentos
  if (error) return { message: mensajeErrorAcceso(error) }

  // Solo redirecciones internas (evita open redirect)
  const next = parsed.data.next?.startsWith('/admin') ? parsed.data.next : '/admin'
  redirect(next)
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/admin/login')
}
