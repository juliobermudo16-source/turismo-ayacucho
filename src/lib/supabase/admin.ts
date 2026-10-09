import 'server-only'
import { createClient } from '@supabase/supabase-js'

/**
 * Cliente con la service role key. Tiene acceso total a la base de datos y a Auth.
 * Solo se usa en Server Actions protegidas con permisos. Nunca se importa en componentes de cliente.
 */
export function createAdminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!key) throw new Error('Falta la variable SUPABASE_SERVICE_ROLE_KEY en el servidor')
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}
