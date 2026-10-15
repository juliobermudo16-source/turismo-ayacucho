'use server'

import { revalidatePath } from 'next/cache'
import { requirePermission } from '@/lib/auth'
import { agregarHospedaje } from '@/lib/hospedaje'
import { leerCsvHospedaje, leerXlsxHospedaje, MAX_BYTES_HOSPEDAJE } from '@/lib/hospedaje-csv'
import { createClient } from '@/lib/supabase/server'

export type HospedajeState = {
  guardados?: number
  ocultos?: number
  errores?: string[]
  error?: string
}

/**
 * Lee el CSV anonimizado, agrega por provincia, mes y tipo, oculta los grupos
 * pequeños y guarda solo los agregados. Las filas individuales no se guardan.
 */
export async function importarHospedaje(_prev: HospedajeState, formData: FormData): Promise<HospedajeState> {
  await requirePermission('statistics.manage')

  const file = formData.get('archivo')
  if (!(file instanceof File) || file.size === 0) return { error: 'Elige un archivo .xlsx o .csv.' }
  const nombre = file.name.toLowerCase()
  if (!nombre.endsWith('.xlsx') && !nombre.endsWith('.csv')) return { error: 'Solo se aceptan archivos .xlsx o .csv.' }
  if (file.size > MAX_BYTES_HOSPEDAJE) return { error: 'El archivo supera 2 MB.' }

  const { registros, errores } = nombre.endsWith('.xlsx')
    ? await leerXlsxHospedaje(await file.arrayBuffer())
    : leerCsvHospedaje(await file.text())
  if (errores.length) {
    return { errores, error: 'El archivo tiene errores. No se guardó nada.' }
  }

  const grupos = agregarHospedaje(registros)
  const filas = grupos.map((g) => ({
    anio: g.anio,
    mes: g.mes,
    provincia: g.provincia,
    tipo: g.tipo,
    establecimientos: g.establecimientos,
    publicable: g.publicable,
    habitaciones_ofertadas: g.publicable ? g.habitacionesOfertadas : null,
    plazas_ofertadas: g.publicable ? g.plazasOfertadas : null,
    habitaciones_ocupadas: g.publicable ? g.habitacionesOcupadas : null,
    arribos: g.publicable ? g.arribos : null,
    arribos_extranjeros: g.publicable ? g.arribosExtranjeros : null,
    arribos_nacionales: g.publicable ? g.arribosNacionales : null,
    pernoctaciones: g.publicable ? g.pernoctaciones : null,
    pernoctaciones_extranjeros: g.publicable ? g.pernoctacionesExtranjeros : null,
    pernoctaciones_nacionales: g.publicable ? g.pernoctacionesNacionales : null,
  }))

  const supabase = await createClient()
  const { error } = await supabase.from('estadisticas_hospedaje').upsert(filas, { onConflict: 'anio,mes,provincia,tipo' })
  if (error) return { error: 'No se pudo guardar. Revisa el archivo o intenta de nuevo.' }

  revalidatePath('/admin/hospedaje')
  return { guardados: filas.filter((f) => f.publicable).length, ocultos: filas.filter((f) => !f.publicable).length }
}
