'use server'

import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'

export type ResetState = { sent?: boolean }

/**
 * Envía el enlace de recuperación. Siempre responde igual, exista o no la cuenta,
 * para no revelar qué correos están registrados.
 */
export async function requestPasswordReset(_prev: ResetState, formData: FormData): Promise<ResetState> {
  const parsed = z.email().safeParse(String(formData.get('email') ?? '').trim())
  if (parsed.success) {
    const site = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'
    const supabase = await createClient()
    await supabase.auth.resetPasswordForEmail(parsed.data, {
      redirectTo: `${site}/auth/confirm?next=/admin/nueva-contrasena`,
    })
  }
  return { sent: true }
}
