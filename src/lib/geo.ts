export type LatLng = { lat: number; lng: number }

/** Distancia en metros entre dos puntos (fórmula de Haversine). */
export function distanceMeters(a: LatLng, b: LatLng): number {
  const R = 6371000
  const toRad = (d: number) => (d * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

/**
 * Ordena paradas por vecino más cercano partiendo de la primera.
 * Heurística simple y explicable (no óptima) para el planificador.
 */
export function orderByNearest<T extends LatLng>(points: T[]): T[] {
  if (points.length <= 2) return [...points]
  const pending = points.slice(1)
  const route: T[] = [points[0]]
  while (pending.length) {
    const last = route[route.length - 1]
    let best = 0
    for (let i = 1; i < pending.length; i++) {
      if (distanceMeters(last, pending[i]) < distanceMeters(last, pending[best])) best = i
    }
    route.push(pending.splice(best, 1)[0])
  }
  return route
}

/**
 * Tiempo estimado de traslado en minutos. La distancia en línea recta se multiplica
 * por 1.4 (factor de desvío por carreteras). A pie hasta 1.5 km (5 km/h); vehículo a 30 km/h.
 */
export function estimateTravelMinutes(meters: number): { minutes: number; mode: 'a pie' | 'vehículo' } {
  const roadMeters = meters * 1.4
  if (roadMeters <= 1500) return { minutes: Math.max(1, Math.round(roadMeters / 83.3)), mode: 'a pie' }
  return { minutes: Math.round(roadMeters / 500), mode: 'vehículo' }
}

export function formatDistance(meters: number): string {
  return meters < 1000 ? `${Math.round(meters)} m` : `${(meters / 1000).toFixed(1)} km`
}
