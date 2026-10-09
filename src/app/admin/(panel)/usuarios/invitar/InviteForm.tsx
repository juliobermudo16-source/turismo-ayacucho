'use client'

import { useActionState } from 'react'
import { inviteUser, type InviteState } from './actions'

export function InviteForm({ roles }: { roles: { code: string; name: string }[] }) {
  const [state, action, pending] = useActionState<InviteState, FormData>(inviteUser, {})
  return (
    <form action={action} className="space-y-4">
      {state.error && <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-800">{state.error}</p>}
      {state.ok && <p role="status" className="rounded-md bg-green-50 p-3 text-sm text-green-900">Invitación enviada. La persona recibirá un correo para crear su contraseña.</p>}
      <div>
        <label htmlFor="email" className="label">Correo institucional</label>
        <input id="email" name="email" type="email" required className="field" />
      </div>
      <div>
        <label htmlFor="role" className="label">Rol</label>
        <select id="role" name="role" required className="field" defaultValue="EDITOR">
          {roles.filter((r) => r.code !== 'SUPER_ADMIN').map((r) => (
            <option key={r.code} value={r.code}>{r.name}</option>
          ))}
        </select>
      </div>
      <button className="btn-primary" disabled={pending}>{pending ? 'Enviando…' : 'Enviar invitación'}</button>
    </form>
  )
}
