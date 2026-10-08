'use server'

import { redirect } from 'next/navigation'
import { z } from 'zod'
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
  // Mensaje genérico: no revelar si el correo existe
  if (error) return { message: 'Credenciales inválidas o cuenta no confirmada.' }

  // Solo redirecciones internas (evita open redirect)
  const next = parsed.data.next?.startsWith('/admin') ? parsed.data.next : '/admin'
  redirect(next)
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/admin/login')
}
