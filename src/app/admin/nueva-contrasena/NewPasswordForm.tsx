'use client'

import { useActionState } from 'react'
import { setNewPassword, type PasswordState } from './actions'

export function NewPasswordForm() {
  const [state, action, pending] = useActionState<PasswordState, FormData>(setNewPassword, {})
  return (
    <form action={action} className="mt-6 space-y-4">
      {state.error && <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-800">{state.error}</p>}
      <div>
        <label htmlFor="password" className="label">Nueva contraseña</label>
        <input id="password" name="password" type="password" autoComplete="new-password" required minLength={12} className="field" />
      </div>
      <div>
        <label htmlFor="confirm" className="label">Repítela</label>
        <input id="confirm" name="confirm" type="password" autoComplete="new-password" required minLength={12} className="field" />
      </div>
      <button className="btn-primary w-full" disabled={pending}>{pending ? 'Guardando…' : 'Guardar contraseña'}</button>
    </form>
  )
}
