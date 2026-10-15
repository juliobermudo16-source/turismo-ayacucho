'use client'

import { useActionState } from 'react'
import { importarHospedaje, type HospedajeState } from './actions'

export function ImportForm() {
  const [state, action, pending] = useActionState<HospedajeState, FormData>(importarHospedaje, {})
  return (
    <form action={action} className="space-y-4">
      {state.error && <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-800">{state.error}</p>}
      {state.errores && state.errores.length > 0 && (
        <ul className="list-inside list-disc rounded-md bg-red-50 p-3 text-sm text-red-800">
          {state.errores.slice(0, 20).map((e) => <li key={e}>{e}</li>)}
        </ul>
      )}
      {state.guardados !== undefined && (
        <p role="status" className="rounded-md bg-green-50 p-3 text-sm text-green-900">
          Guardados {state.guardados} grupos publicables. {state.ocultos} grupos con menos de 5 establecimientos quedaron ocultos.
        </p>
      )}
      <div>
        <label htmlFor="archivo" className="label">Archivo Excel (.xlsx) del formulario anonimizado</label>
        <input id="archivo" name="archivo" type="file" accept=".xlsx,.csv" required className="field" />
        <p className="mt-1 text-xs text-muted">
          Sin RUC, razón social, dirección, teléfono ni correo. Si el archivo trae esos datos, se rechaza completo.
        </p>
      </div>
      <button className="btn-primary" disabled={pending}>{pending ? 'Guardando…' : 'Subir y agregar'}</button>
    </form>
  )
}
