import { NextResponse } from 'next/server'
import { generarIcs } from '@/lib/calendario'
import { getEvent } from '@/lib/public-data'

/** GET /eventos/{slug}/ics — archivo de calendario (RFC 5545) para Apple, Outlook y Android. */
export async function GET(_req: Request, { params }: RouteContext<'/eventos/[slug]/ics'>) {
  const { slug } = await params
  const e = await getEvent(slug)
  if (!e) return NextResponse.json({ error: 'Evento no encontrado' }, { status: 404 })

  const sitio = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'
  return new NextResponse(generarIcs(e, sitio), {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `attachment; filename="${e.slug}.ics"`,
      'Cache-Control': 'public, s-maxage=300',
    },
  })
}
