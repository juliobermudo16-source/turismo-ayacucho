'use client'

import { createBrowserClient } from '@supabase/ssr'
import { useEffect, useState } from 'react'

/**
 * Recibe el enlace de invitación o de recuperación que Supabase envía con la sesión en el hash (#access_token=…).
 * Abre la sesión y lleva a la persona a crear su contraseña.
 */
export default function AuthCallbackPage() {
  const [message, setMessage] = useState('Verificando tu enlace…')

  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.replace(/^#/, ''))
    const accessToken = params.get('access_token')
    const refreshToken = params.get('refresh_token')
    const type = params.get('type')

    if (!accessToken || !refreshToken) {
      window.location.replace('/admin/recuperar?error=enlace')
      return
    }

    const supabase = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    )
    supabase.auth
      .setSession({ access_token: accessToken, refresh_token: refreshToken })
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
