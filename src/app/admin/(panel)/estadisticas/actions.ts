'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { requirePermission } from '@/lib/auth'
import { filaSchema, leerEstadisticas, MAX_BYTES, MAX_FILAS, type FilaEstadistica } from '@/lib/estadisticas'
import { createClient } from '@/lib/supabase/server'

export type ImportState = {
  step?: 'preview' | 'done'
  filas?: FilaEstadistica[]
  datos?: string
  errores?: string[]
  error?: string
  guardadas?: number
}

/** Paso 1: lee el archivo y muestra la vista previa. No guarda nada. */
export async function revisarImportacion(_prev: ImportState, formData: FormData): Promise<ImportState> {
  await requirePermission('statistics.manage')

  const file = formData.get('archivo')
  if (!(file instanceof File) || file.size === 0) return { error: 'Elige un archivo .xlsx.' }
  if (!file.name.toLowerCase().endsWith('.xlsx')) return { error: 'Solo se aceptan archivos .xlsx.' }
  if (file.size > MAX_BYTES) return { error: 'El archivo supera 1 MB.' }

  const { filas, errores } = await leerEstadisticas(await file.arrayBuffer())
  if (errores.length) {
    return { errores, error: 'El archivo tiene errores. Corrígelos y vuelve a subirlo. No se guardó nada.' }
  }
  if (filas.length === 0) return { error: 'El archivo no tiene filas para importar.' }

  return { step: 'preview', filas, datos: JSON.stringify(filas) }
}

/** Paso 2: guarda exactamente lo que se revisó en la vista previa. */
export async function guardarImportacion(_prev: ImportState, formData: FormData): Promise<ImportState> {
  const me = await requirePermission('statistics.manage')

  let parsed: unknown
  try {
    parsed = JSON.parse(String(formData.get('datos') ?? ''))
  } catch {
    return { error: 'La vista previa ya no es válida. Vuelve a subir el archivo.' }
  }
  const arr = z.array(filaSchema).max(MAX_FILAS).safeParse(parsed)
  if (!arr.success) return { error: 'Los datos no son válidos. Vuelve a subir el archivo.' }

  const rows = arr.data.map((f) => ({
    recurso: f.recurso,
    anio: f.anio,
    mes: f.mes,
    local_count: f.local,
    exonerados: f.exonerados,
    nacionales: f.nacionales,
    extranjeros: f.extranjeros,
    fuente: f.fuente,
    updated_by: me.id,
  }))

  const supabase = await createClient()
  const { error } = await supabase.from('estadisticas_visitantes').upsert(rows, { onConflict: 'recurso,anio,mes' })
  if (error) return { error: 'No se pudo guardar: ' + error.message }

  revalidatePath('/admin/estadisticas')
  revalidatePath('/admin')
  return { step: 'done', guardadas: rows.length }
}
