import type { Metadata } from 'next'
import Link from 'next/link'
import { LoginForm } from './LoginForm'

export const metadata: Metadata = { title: 'Acceso administrativo', robots: { index: false } }

export default async function LoginPage({ searchParams }: PageProps<'/admin/login'>) {
  const sp = await searchParams
  const next = typeof sp.next === 'string' ? sp.next : '/admin'
  return (
    <main className="flex flex-1 items-center justify-center bg-gradient-to-br from-brand-50 to-amber-50 px-4 py-16">
      <div className="w-full max-w-sm rounded-2xl border border-line bg-white p-8 shadow-sm">
        <Link href="/" className="text-sm font-bold text-brand-600">← Turismo Ayacucho</Link>
        <h1 className="mt-4 text-2xl font-bold">Acceso administrativo</h1>
        <p className="mt-1 text-sm text-muted">Solo personal autorizado de la Dirección de Turismo.</p>
        <LoginForm next={next} />
        <p className="mt-4 text-center text-sm">
          <Link href="/admin/recuperar" className="font-medium text-brand-600 underline underline-offset-4">¿Olvidaste tu contraseña?</Link>
        </p>
      </div>
    </main>
  )
}
