'use client'

import { useActionState } from 'react'
import { PasswordInput } from '@/components/PasswordInput'
import { signIn } from './actions'

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(signIn, {})
  return (
    <form action={action} className="mt-6 space-y-4">
      {state.message && <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-800">{state.message}</p>}
      <input type="hidden" name="next" value={next} />
      <div>
        <label htmlFor="email" className="label">Correo</label>
        <input id="email" name="email" type="email" autoComplete="username" required className="field" />
        {state.errors?.email && <p className="mt-1 text-xs text-red-700">{state.errors.email[0]}</p>}
      </div>
      <div>
        <label htmlFor="password" className="label">Contraseña</label>
        <PasswordInput id="password" name="password" autoComplete="current-password" required />
      </div>
      <button className="btn-primary w-full" disabled={pending}>{pending ? 'Ingresando…' : 'Ingresar'}</button>
    </form>
  )
}
