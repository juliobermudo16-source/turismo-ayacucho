import type { Metadata } from 'next'
import { Suspense } from 'react'
import { getMapPoints } from '@/lib/public-data'
import { MapExplorer } from './MapExplorer'

export const metadata: Metadata = {
  title: 'Mapa turístico',
  description: 'Mapa interactivo de atractivos, alojamientos, restaurantes, artesanía y eventos.',
  alternates: { canonical: '/mapa' },
}

export const revalidate = 300

export default async function MapPage() {
  const points = await getMapPoints()
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-bold">Mapa turístico</h1>
      <p className="mt-1 text-muted">Activa o desactiva capas, o busca lo que hay cerca de ti.</p>
      <Suspense fallback={<div className="mt-6 h-[560px] rounded-lg bg-stone-200" />}>
        <MapExplorer points={points} />
      </Suspense>
    </div>
  )
}
