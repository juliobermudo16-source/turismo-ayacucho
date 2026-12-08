'use client'

import { useActionState, useState } from 'react'
import { PasswordInput } from '@/components/PasswordInput'
import { LARGO_MINIMO, requisitosContrasena } from '@/lib/contrasena'
import { setNewPassword, type PasswordState } from './actions'

export function NewPasswordForm() {
  const [state, action, pending] = useActionState<PasswordState, FormData>(setNewPassword, {})
  // Campos controlados: lo escrito no se borra si el servidor rechaza la contraseña
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const requisitos = requisitosContrasena(password)
  const completa = requisitos.every((r) => r.cumple)
  const coinciden = confirm.length > 0 && confirm === password

  return (
    <form action={action} className="mt-6 space-y-4">
      {state.error && <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-800">{state.error}</p>}
      <div>
        <label htmlFor="password" className="label">Nueva contraseña</label>
        <PasswordInput id="password" name="password" autoComplete="new-password" required minLength={LARGO_MINIMO}
          value={password} onChange={(e) => setPassword(e.target.value)} aria-describedby="requisitos" />
        <ul id="requisitos" aria-label="Requisitos de la contraseña" className="mt-2 space-y-1 text-sm">
          {requisitos.map((r) => (
            <li key={r.texto} className={r.cumple ? 'text-andes-700' : 'text-muted'}>
              <span aria-hidden>{r.cumple ? '✓' : '○'}</span> {r.texto}
              <span className="sr-only">{r.cumple ? ' (cumple)' : ' (falta)'}</span>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <label htmlFor="confirm" className="label">Repítela</label>
        <PasswordInput id="confirm" name="confirm" autoComplete="new-password" required minLength={LARGO_MINIMO}
          value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        {confirm.length > 0 && (
          <p className={`mt-1 text-sm ${coinciden ? 'text-andes-700' : 'text-red-700'}`}>
            {coinciden ? '✓ Las dos coinciden' : 'Las dos contraseñas todavía no coinciden'}
          </p>
        )}
      </div>
      <button className="btn-primary w-full disabled:opacity-50" disabled={pending || !completa || !coinciden}>
        {pending ? 'Guardando…' : 'Guardar contraseña'}
      </button>
    </form>
  )
}
