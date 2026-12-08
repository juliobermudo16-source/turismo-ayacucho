'use client'

import { createBrowserClient } from '@supabase/ssr'
import { useEffect, useState } from 'react'

/**
 * Recibe los enlaces de Supabase en sus dos formatos:
 * - Invitación: la sesión llega en el hash (#access_token=…).
 * - Recuperación (flujo PKCE): llega un código en la URL (?code=…), que se canjea por la sesión
 *   con el verificador guardado en este navegador al pedir el enlace.
 * Abre la sesión y lleva a la persona a crear su contraseña.
 */
export default function AuthCallbackPage() {
  const [message, setMessage] = useState('Verificando tu enlace…')

  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.replace(/^#/, ''))
    const query = new URLSearchParams(window.location.search)
    const accessToken = params.get('access_token')
    const refreshToken = params.get('refresh_token')
    const code = query.get('code')
    // Solo la recuperación usa ?code= en este sistema; las invitaciones llegan por el hash
    const type = code ? 'recovery' : params.get('type')

    if (!code && (!accessToken || !refreshToken)) {
      window.location.replace('/admin/recuperar?error=enlace')
      return
    }

    // Sin detección automática: si el cliente canjea el ?code= al iniciarse, el canje de abajo
    // falla porque el verificador PKCE ya se usó, y la persona ve "enlace no válido" aunque
    // su sesión sí se abrió. Aquí se canjea una sola vez, de forma explícita.
    const supabase = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      { auth: { detectSessionInUrl: false } },
    )
    const sesion = code
      ? supabase.auth.exchangeCodeForSession(code)
      : supabase.auth.setSession({ access_token: accessToken!, refresh_token: refreshToken! })
    sesion
      .then(({ error }) => {
        if (error) {
          setMessage('El enlace no es válido o ya venció.')
          window.location.replace('/admin/recuperar?error=enlace')
          return
        }
        // Invitación y recuperación terminan en la misma pantalla: crear la contraseña
        window.location.replace(type === 'invite' || type === 'recovery' ? '/admin/nueva-contrasena' : '/admin')
      })
  }, [])

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <p role="status" className="text-muted">{message}</p>
    </main>
  )
}
