import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { componerRespuesta, MAX_PREGUNTA } from '@/lib/asistente'
import { listAttractions, listEvents, listProviders } from '@/lib/public-data'

const query = z.object({ q: z.string().trim().min(1).max(MAX_PREGUNTA) })

/**
 * GET /api/v1/asistente?q=¿Cómo llego a Wari?
 * Asistente turístico: responde solo con datos publicados (sin IA externa ni datos personales).
 * Cacheable en CDN por pregunta.
 */
export async function GET(request: NextRequest) {
  const parsed = query.safeParse({ q: request.nextUrl.searchParams.get('q') ?? '' })
  if (!parsed.success) {
    return NextResponse.json({ error: `Escribe una pregunta de hasta ${MAX_PREGUNTA} caracteres.` }, { status: 400 })
  }

  try {
    const [atractivos, prestadores, eventos] = await Promise.all([
      listAttractions(),
      listProviders(),
      listEvents({ upcomingOnly: true }),
    ])
    const respuesta = componerRespuesta(parsed.data.q, { atractivos, prestadores, eventos })
    return NextResponse.json(respuesta, { headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300' } })
  } catch {
    return NextResponse.json({ error: 'No pude consultar la información. Intenta de nuevo.' }, { status: 500 })
  }
}
