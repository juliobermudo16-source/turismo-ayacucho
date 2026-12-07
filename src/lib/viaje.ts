/**
 * Datos de viaje para el turista: tiempos, filtros y recomendaciones por altitud.
 * Las recomendaciones siguen la "Matriz de seguridad, altitud y temporadas climáticas"
 * del documento de especificación de la plataforma (sección 7.2).
 */

/** "Centro de la ciudad", "35 min" o "1 h 53 min". */
export function formatearTiempo(minutos: number | null | undefined): string {
  if (minutos == null) return 'Sin dato'
  if (minutos <= 5) return 'En la ciudad'
  if (minutos < 60) return `${minutos} min`
  const h = Math.floor(minutos / 60)
  const m = minutos % 60
  return m === 0 ? `${h} h` : `${h} h ${m} min`
}

/** Separa miles con un espacio no separable, como se escribe en español: «3 477». */
export function formatearMiles(n: number): string {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0')
}

export function formatearAltitud(m: number | null | undefined): string {
  return m == null ? 'Sin dato' : `${formatearMiles(m)} m s. n. m.`
}

export function formatearDistancia(km: number | null | undefined): string {
  if (km == null) return 'Sin dato'
  if (km < 1) return 'Centro'
  return `${Number(km).toLocaleString('es-PE', { maximumFractionDigits: 0 })} km`
}

/** Grupos de filtro del listado (como en el prototipo de Stitch). */
export const GRUPOS = [
  { clave: 'todos', etiqueta: 'Todos', categorias: [] as string[] },
  { clave: 'historia', etiqueta: 'Arqueología e historia', categorias: ['arqueologico', 'historico'] },
  { clave: 'naturaleza', etiqueta: 'Naturaleza', categorias: ['natural'] },
  { clave: 'fe-artesania', etiqueta: 'Fe y artesanía', categorias: ['religioso', 'artesanal'] },
] as const

export type ClaveGrupo = (typeof GRUPOS)[number]['clave']

export function grupoDe(clave: string | undefined): (typeof GRUPOS)[number] {
  return GRUPOS.find((g) => g.clave === clave) ?? GRUPOS[0]
}

/** Rangos de distancia del filtro "Cualquier distancia". */
export const DISTANCIAS = [
  { clave: '', etiqueta: 'Cualquier distancia', maxKm: Infinity },
  { clave: 'ciudad', etiqueta: 'En la ciudad (menos de 10 km)', maxKm: 10 },
  { clave: 'dia', etiqueta: 'Excursión de un día (menos de 150 km)', maxKm: 150 },
  { clave: 'lejos', etiqueta: 'Viaje de varios días', maxKm: Infinity },
] as const

export function filtraDistancia(km: number | null | undefined, clave: string): boolean {
  if (!clave) return true
  if (km == null) return false
  if (clave === 'ciudad') return km < 10
  if (clave === 'dia') return km < 150
  if (clave === 'lejos') return km >= 150
  return true
}

export type Recomendacion = { zona: string; rango: string; consejos: string[] }

/** Recomendaciones según el piso altitudinal (matriz 7.2 del documento de especificación). */
export function recomendacionesPorAltitud(altitud: number | null | undefined): Recomendacion | null {
  if (altitud == null) return null
  if (altitud < 1500) {
    return {
      zona: 'Selva alta',
      rango: '500 a 1 500 m s. n. m.',
      consejos: ['Clima cálido y húmedo todo el año.', 'Usa repelente, ropa ligera y bloqueador solar.', 'Se recomienda la vacuna contra la fiebre amarilla.'],
    }
  }
  if (altitud < 3000) {
    return {
      zona: 'Valle interandino templado',
      rango: '2 400 a 2 900 m s. n. m.',
      consejos: ['Clima seco: templado de día y fresco de noche.', 'Buen lugar para aclimatarte el primer día antes de subir más alto.', 'Lleva bloqueador y una casaca para la noche.'],
    }
  }
  if (altitud < 3850) {
    return {
      zona: 'Quechua alta y suni',
      rango: '3 000 a 3 800 m s. n. m.',
      consejos: ['Radiación solar alta: usa bloqueador, lentes y sombrero.', 'La temperatura baja rápido al atardecer: lleva abrigo.', 'Hidrátate y camina a ritmo pausado.'],
    }
  }
  return {
    zona: 'Puna y alta montaña',
    rango: 'Más de 3 900 m s. n. m.',
    consejos: [
      'Riesgo de mal de altura (soroche): no hagas caminatas exigentes el primer día.',
      'Lleva ropa térmica impermeable y cortavientos.',
      'Revisa el clima en temporada de lluvias (enero a marzo).',
    ],
  }
}

/** Números de emergencia del Perú (atención gratuita). */
export const EMERGENCIAS = [
  { numero: '105', servicio: 'Policía Nacional del Perú' },
  { numero: '116', servicio: 'Bomberos' },
  { numero: '106', servicio: 'SAMU (emergencias médicas)' },
] as const
