/**
 * Indicadores de visitantes a partir de «estadisticas_visitantes».
 * Solo agrega cifras reales: no estima meses vacíos ni inventa comparaciones.
 */

/** Pasajeros del aeropuerto Alfredo Mendívil Duarte, enero–abril 2026 (hoja AEROPUERTO de la DIRCETUR). No son turistas. */
export const AEROPUERTO_PASAJEROS_2026 = 135548

export const MESES_CORTOS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Set', 'Oct', 'Nov', 'Dic']
export const MESES_LARGOS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Setiembre', 'Octubre', 'Noviembre', 'Diciembre']

export type FilaVisitantes = {
  recurso: string
  anio: number
  mes: number
  local_count: number
  exonerados: number
  nacionales: number
  extranjeros: number
  total: number
  fuente: string
}

export type Desglose = { nacionales: number; extranjeros: number; locales: number; exonerados: number; total: number }

export type ResumenRecurso = Desglose & {
  nombre: string
  /** Total por mes (índice 0 = enero); null si el mes no tiene registro. */
  meses: (number | null)[]
  fuentes: string[]
  /** Variación frente a los mismos meses del año anterior; null si no hay con qué comparar. */
  variacion: number | null
}

const vacio = (): Desglose => ({ nacionales: 0, extranjeros: 0, locales: 0, exonerados: 0, total: 0 })

function sumar(acc: Desglose, f: FilaVisitantes) {
  acc.nacionales += f.nacionales
  acc.extranjeros += f.extranjeros
  acc.locales += f.local_count
  acc.exonerados += f.exonerados
  acc.total += f.total
}

/**
 * Resume las filas de un año por recurso. Si se indica `mes`, los totales y el desglose
 * se limitan a ese mes (la serie mensual se conserva completa para el gráfico).
 * La variación solo se calcula si el año anterior tiene registro en todos los meses comparados.
 */
export function resumirVisitantes(filas: FilaVisitantes[], anio: number, mes?: number) {
  const delAnio = filas.filter((f) => f.anio === anio)
  const anterior = filas.filter((f) => f.anio === anio - 1)
  const nombres = [...new Set(delAnio.map((f) => f.recurso))].sort((a, b) => a.localeCompare(b, 'es'))

  const recursos: ResumenRecurso[] = nombres.map((nombre) => {
    const propias = delAnio.filter((f) => f.recurso === nombre)
    const meses = Array.from({ length: 12 }, (_, m) => propias.find((f) => f.mes === m + 1)?.total ?? null)
    const consideradas = mes ? propias.filter((f) => f.mes === mes) : propias
    const desglose = vacio()
    consideradas.forEach((f) => sumar(desglose, f))

    const previas = anterior.filter((f) => f.recurso === nombre)
    const mesesComparados = consideradas.map((f) => f.mes)
    const comparables = mesesComparados.length > 0 && mesesComparados.every((m) => previas.some((p) => p.mes === m))
    const totalPrevio = comparables ? previas.filter((p) => mesesComparados.includes(p.mes)).reduce((a, p) => a + p.total, 0) : 0
    const variacion = comparables && totalPrevio > 0 ? ((desglose.total - totalPrevio) / totalPrevio) * 100 : null

    return { nombre, meses, ...desglose, fuentes: [...new Set(propias.map((f) => f.fuente))], variacion }
  })

  const totales = vacio()
  recursos.forEach((r) => {
    totales.nacionales += r.nacionales
    totales.extranjeros += r.extranjeros
    totales.locales += r.locales
    totales.exonerados += r.exonerados
    totales.total += r.total
  })
  const mesesConDatos = [...new Set(delAnio.map((f) => f.mes))].sort((a, b) => a - b)

  return { recursos, totales, mesesConDatos }
}

/** «ene–jul», «mar» o «ene, mar y may» según los meses con registro. */
export function rangoMeses(meses: number[]): string {
  if (meses.length === 0) return ''
  const corto = (m: number) => MESES_CORTOS[m - 1].toLowerCase()
  const continuos = meses.every((m, i) => i === 0 || m === meses[i - 1] + 1)
  if (meses.length === 1) return corto(meses[0])
  if (continuos) return `${corto(meses[0])}–${corto(meses[meses.length - 1])}`
  return `${meses.slice(0, -1).map(corto).join(', ')} y ${corto(meses[meses.length - 1])}`
}

/** Porcentaje entero de una parte; 0 si el total es 0. Si es menor a 1 % pero no cero, «<1». */
export function porcentaje(parte: number, total: number): string {
  if (total <= 0 || parte <= 0) return '0'
  const p = (parte / total) * 100
  return p < 1 ? '<1' : Math.round(p).toString()
}
