'use client'

import { useActionState } from 'react'
import { Icono } from '@/components/admin/Icono'
import { PasswordInput } from '@/components/PasswordInput'
import { signIn } from './actions'

/** Ajustes visuales del diseño de Stitch sobre la clase base `field`. */
const CAMPO = 'rounded-xl! border-stone-200! bg-stone-50/60! py-3! pl-11! focus:bg-white! focus:ring-2 focus:ring-brand-500/20'

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(signIn, {})
  return (
    <form action={action} className="mt-7 space-y-5">
      {state.message && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{state.message}</p>}
      <input type="hidden" name="next" value={next} />
      <div>
        <label htmlFor="email" className="mb-1.5 block text-sm font-semibold text-stone-700">Correo</label>
        <div className="relative">
          <span className="pointer-events-none absolute inset-y-0 left-0 z-10 flex items-center pl-3.5 text-stone-400">
            <Icono nombre="correo" className="h-5 w-5" />
          </span>
          <input id="email" name="email" type="email" autoComplete="username" required className={`field ${CAMPO}`} />
        </div>
        {state.errors?.email && <p className="mt-1 text-xs text-red-700">{state.errors.email[0]}</p>}
      </div>
      <div>
        <label htmlFor="password" className="mb-1.5 block text-sm font-semibold text-stone-700">Contraseña</label>
        <div className="relative">
          <span className="pointer-events-none absolute inset-y-0 left-0 z-10 flex items-center pl-3.5 text-stone-400">
            <Icono nombre="candado" className="h-5 w-5" />
          </span>
          <PasswordInput id="password" name="password" autoComplete="current-password" required className={CAMPO} />
        </div>
      </div>
      <div className="pt-2">
        <button
          disabled={pending}
          className="group flex w-full items-center justify-center gap-2.5 rounded-xl bg-gradient-to-br from-orange-600 via-brand-500 to-brand-700 px-6 py-3.5 text-sm font-semibold text-white shadow-[0_10px_20px_-5px_rgba(194,65,12,0.4)] transition hover:-translate-y-0.5 hover:shadow-[0_15px_25px_-5px_rgba(194,65,12,0.5)] active:translate-y-0 disabled:translate-y-0 disabled:opacity-60"
        >
          <span>{pending ? 'Ingresando…' : 'Ingresar'}</span>
          <Icono nombre="flecha" className="h-4 w-4 transition-transform group-hover:translate-x-1" grosor={2.25} />
        </button>
      </div>
    </form>
  )
}
