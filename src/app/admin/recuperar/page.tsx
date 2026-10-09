import type { Metadata } from 'next'
import Link from 'next/link'
import { RecoverForm } from './RecoverForm'

export const metadata: Metadata = { title: 'Recuperar contraseña', robots: { index: false } }

export default async function RecoverPage({ searchParams }: PageProps<'/admin/recuperar'>) {
  const sp = await searchParams
  const expired = sp.error === 'enlace'
  return (
    <main className="flex flex-1 items-center justify-center bg-gradient-to-br from-brand-50 to-amber-50 px-4 py-16">
      <div className="w-full max-w-sm rounded-2xl border border-line bg-white p-8 shadow-sm">
        <Link href="/admin/login" className="text-sm font-bold text-brand-600">← Volver al acceso</Link>
        <h1 className="mt-4 text-2xl font-bold">Recuperar contraseña</h1>
        <p className="mt-1 text-sm text-muted">Escribe tu correo institucional y te enviaremos un enlace para crear una nueva contraseña.</p>
        {expired && (
          <p role="alert" className="mt-4 rounded-md bg-amber-50 p-3 text-sm text-amber-900">
            El enlace no es válido o ya venció. Pide uno nuevo.
          </p>
        )}
        <RecoverForm />
      </div>
    </main>
  )
}
