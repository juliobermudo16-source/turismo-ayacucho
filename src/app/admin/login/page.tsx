import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { Icono } from '@/components/admin/Icono'
import { LoginForm } from './LoginForm'

export const metadata: Metadata = { title: 'Acceso administrativo', robots: { index: false } }

/** Foto real con licencia libre (la misma de la ficha de la Plaza Mayor). */
const FOTO = {
  src: '/images/atractivos/plaza-mayor-huamanga.webp',
  credito: 'Foto: Eduardo Zambrano, Wikimedia Commons, CC BY-SA 2.0',
}

export default async function LoginPage({ searchParams }: PageProps<'/admin/login'>) {
  const sp = await searchParams
  const next = typeof sp.next === 'string' ? sp.next : '/admin'
  return (
    <main className="flex min-h-screen flex-1 flex-col lg:flex-row">
      {/* Panel editorial con la foto (solo en pantallas grandes) */}
      <aside className="relative hidden overflow-hidden bg-ink p-12 lg:flex lg:w-[55%] lg:flex-col lg:justify-between xl:p-16">
        <Image src={FOTO.src} alt="Plaza Mayor de Huamanga, Ayacucho" fill priority sizes="55vw" className="object-cover" />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-stone-950/90 via-stone-900/45 to-stone-950/35" />
        <p className="relative z-10">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/15 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-white backdrop-blur-md">
            <span className="h-2 w-2 rounded-full bg-brand-500" />
            Panel interno · Acceso restringido
          </span>
        </p>
        <div className="relative z-10 my-auto max-w-xl py-12">
          <p className="font-display text-4xl font-bold leading-tight tracking-tight text-white xl:text-5xl">Turismo Ayacucho</p>
          <p className="mt-4 text-base leading-relaxed text-stone-200 xl:text-lg">
            Plataforma de gestión y promoción turística de la región Ayacucho: atractivos, prestadores, eventos y estadísticas de visitantes.
          </p>
        </div>
        <p className="relative z-10 flex items-center gap-2 text-xs tracking-wide text-stone-300">
          <Icono nombre="lugar" className="h-4 w-4 text-brand-500" />
          <span>Plaza Mayor de Huamanga, Ayacucho · {FOTO.credito}</span>
        </p>
      </aside>

      {/* Formulario */}
      <div className="flex w-full flex-1 flex-col items-center justify-center bg-paper p-6 sm:p-10 lg:w-[45%] lg:p-12">
        <div className="w-full max-w-[420px]">
          <p className="mb-6 flex justify-center lg:hidden">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-500/20 bg-white px-4 py-1.5 text-xs font-semibold uppercase tracking-wide text-brand-700 shadow-sm">
              <span className="h-2 w-2 rounded-full bg-brand-500" />
              Panel interno · Acceso restringido
            </span>
          </p>
          <section aria-labelledby="titulo-acceso" className="overflow-hidden rounded-2xl border border-brand-500/10 bg-white shadow-[0_25px_50px_-12px_rgba(124,45,18,0.12),0_10px_20px_-8px_rgba(194,65,12,0.08)]">
            <div aria-hidden="true" className="h-1.5 w-full bg-gradient-to-r from-orange-600 via-brand-500 to-brand-700" />
            <div className="p-7 sm:p-9">
              <Link href="/" className="group mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-brand-600 hover:text-brand-700">
                <span className="transition-transform group-hover:-translate-x-1">←</span> Volver a Turismo Ayacucho
              </Link>
              <h1 id="titulo-acceso" className="font-display text-3xl font-bold leading-tight tracking-tight text-stone-900 sm:text-[32px]">
                Acceso administrativo
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-stone-500">Solo personal autorizado de la Dirección de Turismo.</p>
              <LoginForm next={next} />
              <p className="mt-6 border-t border-stone-100 pt-5 text-center">
                <Link href="/admin/recuperar" className="text-sm font-medium text-brand-600 underline-offset-4 hover:text-brand-700 hover:underline">
                  ¿Olvidaste tu contraseña?
                </Link>
              </p>
            </div>
          </section>
          <p className="mt-6 text-center text-xs text-stone-500">© {new Date().getFullYear()} Turismo Ayacucho · Proyecto académico</p>
        </div>
      </div>
    </main>
  )
}
