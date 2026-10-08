import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="mx-auto flex max-w-xl flex-1 flex-col items-center justify-center px-4 py-24 text-center">
      <p className="text-6xl font-bold text-brand-500">404</p>
      <h1 className="mt-4 text-2xl font-bold">Página no encontrada</h1>
      <p className="mt-2 text-muted">El contenido no existe o aún no ha sido publicado.</p>
      <Link href="/" className="btn-primary mt-6">Volver al inicio</Link>
    </main>
  )
}
