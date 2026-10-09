'use client'

import { useActionState } from 'react'
import { guardarImportacion, revisarImportacion, type ImportState } from './actions'

const vacio: ImportState = {}

export function ImportForm() {
  const [revision, revisar, revisando] = useActionState(revisarImportacion, vacio)
  const [guardado, guardar, guardando] = useActionState(guardarImportacion, vacio)

  if (guardado.step === 'done') {
    return (
      <p role="status" className="rounded-md bg-green-50 p-3 text-sm text-green-900">
        Se guardaron {guardado.guardadas} registros. El panel ya muestra los datos nuevos.
      </p>
    )
  }

  if (revision.step === 'preview' && revision.filas) {
    return (
      <div className="space-y-4">
        <p className="text-sm">
          Vista previa: <strong>{revision.filas.length} filas</strong> listas para guardar. Revisa antes de confirmar.
        </p>
        <div className="max-h-72 overflow-auto rounded-md border border-line">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-stone-100 uppercase text-muted">
              <tr><th className="p-2">Recurso</th><th className="p-2">Año</th><th className="p-2">Mes</th><th className="p-2 text-right">Local</th><th className="p-2 text-right">Exon.</th><th className="p-2 text-right">Nac.</th><th className="p-2 text-right">Extr.</th></tr>
            </thead>
            <tbody>
              {revision.filas.map((f, i) => (
                <tr key={i} className="border-t border-line">
                  <td className="p-2">{f.recurso}</td>
                  <td className="p-2">{f.anio}</td>
                  <td className="p-2">{f.mes}</td>
                  <td className="p-2 text-right">{f.local}</td>
                  <td className="p-2 text-right">{f.exonerados}</td>
                  <td className="p-2 text-right">{f.nacionales}</td>
                  <td className="p-2 text-right">{f.extranjeros}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {guardado.error && <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-800">{guardado.error}</p>}
        <form action={guardar} className="flex flex-wrap gap-3">
          <input type="hidden" name="datos" value={revision.datos} />
          <button className="btn-primary" disabled={guardando}>{guardando ? 'Guardando…' : 'Confirmar y guardar'}</button>
          <a href="/admin/estadisticas" className="btn-secondary">Cancelar</a>
        </form>
      </div>
    )
  }

  return (
    <form action={revisar} className="space-y-4">
      {revision.error && <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-800">{revision.error}</p>}
      {revision.errores && (
        <ul role="alert" className="list-inside list-disc rounded-md bg-red-50 p-3 text-sm text-red-800">
          {revision.errores.slice(0, 20).map((e, i) => <li key={i}>{e}</li>)}
        </ul>
      )}
      <div>
        <label htmlFor="archivo" className="label">Archivo Excel (.xlsx, máximo 1 MB)</label>
        <input id="archivo" name="archivo" type="file" accept=".xlsx" required className="field" />
      </div>
      <button className="btn-primary" disabled={revisando}>{revisando ? 'Revisando…' : 'Revisar archivo'}</button>
    </form>
  )
}
