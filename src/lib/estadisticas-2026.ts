/**
 * Visitantes 2026, según los registros de la DIRCETUR Ayacucho (archivo "ESTADISTICA DE RECURSOS TURISTICOS 2024",
 * hojas de 2026). Solo incluye recursos con meses completos y año confirmado en la hoja.
 * No incluye datos personales de personas naturales.
 */

export const MESES_2026 = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul'] as const

export const RECURSOS_2026 = [
  {
    nombre: 'Santuario Pampa de Ayacucho',
    fuente: 'DIRCETUR-DT (hoja "PAMPA DE AYACUCHO")',
    // Total de visitantes por mes: local + exonerados + nacionales + extranjeros
    mensual: [17132, 28803, 10400, 23902, 13741, 11668, 21191],
  },
  {
    nombre: 'Occochaca (Huanta)',
    fuente: 'DIRCETUR-DT (hoja "OCCOCHACA")',
    mensual: [775, 919, 179, 1121, 914, 806, 1188],
  },
  {
    nombre: 'Galeras Pampa',
    fuente: 'MINCETUR (hoja "galeras pampa")',
    mensual: [158, 133, 113, 187, 177, 352, 255],
  },
] as const

/** Pasajeros del aeropuerto Alfredo Mendívil Duarte (llegadas + salidas), enero–abril 2026. No son turistas. */
export const AEROPUERTO_2026 = {
  fuente: 'DIRCETUR-DT (hoja "AEROPUERTO")',
  pasajerosEneroAbril: 135548,
}

export function totalMensual(): number[] {
  return MESES_2026.map((_, i) => RECURSOS_2026.reduce((acc, r) => acc + r.mensual[i], 0))
}

export function totalAnual(): number {
  return RECURSOS_2026.reduce((acc, r) => acc + r.mensual.reduce((a, b) => a + b, 0), 0)
}
