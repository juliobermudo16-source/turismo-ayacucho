import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { NewPasswordForm } from './NewPasswordForm'

export const metadata: Metadata = { title: 'Nueva contraseña', robots: { index: false } }

export default async function NewPasswordPage() {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  // Solo accesible con la sesión que abre el enlace del correo
  if (!data?.claims?.sub) redirect('/admin/recuperar?error=enlace')

  return (
    <main className="flex flex-1 items-center justify-center bg-gradient-to-br from-brand-50 to-amber-50 px-4 py-16">
      <div className="w-full max-w-sm rounded-2xl border border-line bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold">Nueva contraseña</h1>
        <p className="mt-1 text-sm text-muted">El botón se activa cuando la contraseña cumple todos los requisitos y las dos coinciden.</p>
        <NewPasswordForm />
      </div>
    </main>
  )
}
