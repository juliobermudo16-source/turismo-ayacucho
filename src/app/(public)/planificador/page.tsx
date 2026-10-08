import type { Metadata } from 'next'
import { listAttractions, listProviders } from '@/lib/public-data'
import { Planner, type PlannerPlace } from './Planner'

export const metadata: Metadata = {
  title: 'Planificador de itinerarios',
  description: 'Arma tu itinerario por días con distancias, tiempos estimados y orden de visita sugerido.',
  alternates: { canonical: '/planificador' },
}

export const revalidate = 300

export default async function PlannerPage() {
  const [attractions, providers] = await Promise.all([listAttractions(), listProviders({ types: ['RESTAURANTE', 'HOTEL', 'HOSTAL', 'ALOJAMIENTO'] })])
  const places: PlannerPlace[] = [
    ...attractions.map((a) => ({ id: a.id, name: a.name, kind: 'Atractivo', lat: a.latitude, lng: a.longitude, visitMinutes: 90 })),
    ...providers
      .filter((p) => p.latitude != null && p.longitude != null)
      .map((p) => ({
        id: p.id, name: p.trade_name, kind: p.type === 'RESTAURANTE' ? 'Restaurante' : 'Alojamiento',
        lat: p.latitude!, lng: p.longitude!, visitMinutes: p.type === 'RESTAURANTE' ? 60 : 0,
      })),
  ]
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-bold">Planificador de itinerarios</h1>
      <p className="mt-1 max-w-2xl text-muted">
        Elige los lugares de cada día. El orden de visita se sugiere por cercanía; los tiempos son estimaciones
        (distancia en línea recta × 1,4; a pie hasta 1,5 km, vehículo a 30 km/h).
      </p>
      <Planner places={places} />
    </div>
  )
}
