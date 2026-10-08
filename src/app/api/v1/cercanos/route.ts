import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createPublicClient } from '@/lib/supabase/server'

const query = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  radio: z.coerce.number().int().min(100).max(50000).default(3000),
})

/**
 * GET /api/v1/cercanos?lat=-13.16&lng=-74.22&radio=3000
 * Lugares publicados dentro de un radio (PostGIS ST_DWithin). Respuesta cacheable en CDN.
 */
export async function GET(request: NextRequest) {
  const parsed = query.safeParse(Object.fromEntries(request.nextUrl.searchParams))
  if (!parsed.success) {
    return NextResponse.json({ error: 'Parámetros inválidos', details: z.flattenError(parsed.error).fieldErrors }, { status: 400 })
  }
  const { lat, lng, radio } = parsed.data
  const { data, error } = await createPublicClient().rpc('nearby_places', { lat, lng, radius_m: radio })
  if (error) return NextResponse.json({ error: 'Error al consultar' }, { status: 500 })

  return NextResponse.json(
    { data, meta: { lat, lng, radio, total: data.length } },
    { headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300' } },
  )
}
