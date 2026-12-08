'use client'

import { createContext, startTransition, use, useActionState, type ReactNode } from 'react'
import type { FormState } from '@/lib/validation'

type Action = (prev: FormState, formData: FormData) => Promise<FormState>

const Guardando = createContext(false)

/**
 * Formulario con Server Action + estado de errores (useActionState).
 * Con `sinBoton`, el formulario coloca su propio <BotonGuardar /> donde lo necesite.
 */
export function AdminForm({
  action, children, submitLabel = 'Guardar', sinBoton = false,
}: { action: Action; children: (errors: FormState['errors']) => ReactNode; submitLabel?: string; sinBoton?: boolean }) {
  const [state, formAction, pending] = useActionState(action, {})
  return (
    <form
      action={formAction}
      // Con JavaScript se envía a mano: React 19 vacía el formulario tras cada acción y,
      // si había errores de validación, la persona perdería lo que escribió.
      // Sin JavaScript sigue funcionando con `action`.
      onSubmit={(e) => {
        e.preventDefault()
        const datos = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter)
        startTransition(() => formAction(datos))
      }}
      className="space-y-5"
    >
      {state.message && (
        <p role="alert" className={`rounded-md p-3 text-sm ${state.ok ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>
          {state.message}
        </p>
      )}
      <Guardando value={pending}>
        {children(state.errors)}
        {!sinBoton && <BotonGuardar>{submitLabel}</BotonGuardar>}
      </Guardando>
    </form>
  )
}

/** Botón de envío que se desactiva mientras el formulario se guarda. */
export function BotonGuardar({ children = 'Guardar', className = 'btn-primary' }: { children?: ReactNode; className?: string }) {
  const pending = use(Guardando)
  return (
    <button type="submit" disabled={pending} className={className}>
      {pending ? 'Guardando…' : children}
    </button>
  )
}

type FieldProps = {
  label: string
  name: string
  defaultValue?: string | number | null
  errors?: FormState['errors']
  type?: string
  required?: boolean
  textarea?: boolean
  rows?: number
  options?: Record<string, string>
  hint?: string
  step?: string
  className?: string
}

export function Field({ label, name, defaultValue, errors, type = 'text', required, textarea, rows = 4, options, hint, step, className }: FieldProps) {
  const error = errors?.[name]?.[0]
  const common = {
    id: name,
    name,
    required,
    defaultValue: defaultValue ?? '',
    'aria-invalid': Boolean(error),
    'aria-describedby': error ? `${name}-error` : undefined,
    className: 'field',
  }
  return (
    <div className={className}>
      <label htmlFor={name} className="label">
        {label} {required && <span className="text-red-700" aria-hidden>*</span>}
      </label>
      {options ? (
        <select {...common}>
          {!required && <option value="">—</option>}
          {/* Obligatorio y sin valor: obliga a elegir en lugar de tomar la primera opción */}
          {required && (defaultValue == null || defaultValue === '') && <option value="" disabled>Selecciona…</option>}
          {Object.entries(options).map(([value, text]) => (
            <option key={value} value={value}>{text}</option>
          ))}
        </select>
      ) : textarea ? (
        <textarea {...common} rows={rows} />
      ) : (
        <input {...common} type={type} step={step} />
      )}
      {hint && !error && <p className="mt-1 text-xs text-muted">{hint}</p>}
      {error && <p id={`${name}-error`} className="mt-1 text-xs text-red-700">{error}</p>}
    </div>
  )
}

export function FileField({ label, name, current }: { label: string; name: string; current?: string | null }) {
  return (
    <div>
      <label htmlFor={name} className="label">{label}</label>
      <input id={name} name={name} type="file" accept="image/jpeg,image/png,image/webp" className="field" />
      <p className="mt-1 text-xs text-muted">JPG, PNG o WebP, máximo 4 MB. {current && 'Ya existe una imagen; subir otra la reemplaza.'}</p>
    </div>
  )
}

export const SLUG_HINT = 'Se usa en la URL pública. Ej.: laguna-de-paca'
