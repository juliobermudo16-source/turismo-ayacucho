'use client'

import { useActionState } from 'react'
import type { FormState } from '@/lib/validation'

export function RoleForm({ action, current, roles, disabled }: {
  action: (prev: FormState, fd: FormData) => Promise<FormState>
  current: string
  roles: { code: string; name: string }[]
  disabled?: boolean
}) {
  const [state, formAction, pending] = useActionState(action, {})
  return (
    <form action={formAction} className="flex flex-wrap items-center gap-2">
      <select name="role" defaultValue={current} disabled={disabled} className="field w-44 py-1" aria-label="Rol">
        {roles.map((r) => <option key={r.code} value={r.code}>{r.name}</option>)}
      </select>
      {!disabled && <button className="btn-secondary py-1" disabled={pending}>Asignar</button>}
      {state.message && <span className={`text-xs ${state.ok ? 'text-green-700' : 'text-red-700'}`}>{state.message}</span>}
    </form>
  )
}
