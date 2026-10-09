'use client'

import { useActionState } from 'react'
import { PasswordInput } from '@/components/PasswordInput'
import { setNewPassword, type PasswordState } from './actions'

export function NewPasswordForm() {
  const [state, action, pending] = useActionState<PasswordState, FormData>(setNewPassword, {})
  return (
    <form action={action} className="mt-6 space-y-4">
      {state.error && <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-800">{state.error}</p>}
      <div>
        <label htmlFor="password" className="label">Nueva contraseña</label>
        <PasswordInput id="password" name="password" autoComplete="new-password" required minLength={12} />
      </div>
      <div>
        <label htmlFor="confirm" className="label">Repítela</label>
        <PasswordInput id="confirm" name="confirm" autoComplete="new-password" required minLength={12} />
      </div>
      <button className="btn-primary w-full" disabled={pending}>{pending ? 'Guardando…' : 'Guardar contraseña'}</button>
    </form>
  )
}
