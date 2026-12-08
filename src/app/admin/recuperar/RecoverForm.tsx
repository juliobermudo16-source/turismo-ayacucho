'use client'

import { useActionState } from 'react'
import { requestPasswordReset, type ResetState } from './actions'

export function RecoverForm() {
  const [state, action, pending] = useActionState<ResetState, FormData>(requestPasswordReset, {})

  if (state.sent) {
    return (
      <p role="status" className="mt-6 rounded-md bg-green-50 p-3 text-sm text-green-900">
        Si el correo está registrado, recibirás un enlace en unos minutos. Revisa también la carpeta de spam y ábrelo en este mismo navegador.
      </p>
    )
  }

  return (
    <form action={action} className="mt-6 space-y-4">
      <div>
        <label htmlFor="email" className="label">Correo</label>
        <input id="email" name="email" type="email" autoComplete="username" required className="field" />
      </div>
      <button className="btn-primary w-full" disabled={pending}>{pending ? 'Enviando…' : 'Enviar enlace'}</button>
    </form>
  )
}
