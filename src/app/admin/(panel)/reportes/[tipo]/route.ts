import { NextResponse } from 'next/server'
import { can, getCurrentUser } from '@/lib/auth'
import { toCsv } from '@/lib/csv'
import { createClient } from '@/lib/supabase/server'

export async function GET(_req: Request, ctx: RouteContext<'/admin/reportes/[tipo]'>) {
  const user = await getCurrentUser()
  if (!can(user, 'reports.export')) return NextResponse.json({ error: 'No autorizado' }, { status: 403 })

  const { tipo } = await ctx.params
  const supabase = await createClient()
  let rows: Record<string, unknown>[] = []

  switch (tipo) {
    case 'prestadores': {
      const { data } = await supabase.from('providers').select('trade_name, type, ruc, representative, status, district, address, phone, email, latitude, longitude, created_at').is('deleted_at', null).order('trade_name')
      rows = data ?? []
      break
    }
    case 'atractivos': {
      const { data } = await supabase.from('attractions').select('name, slug, status, province, district, difficulty, conservation, latitude, longitude, altitude_m, road_km, road_minutes, featured, published_at, categories(name)').is('deleted_at', null).order('name')
      rows = (data ?? []).map(({ categories, ...r }) => ({ ...r, category: categories?.name }))
      break
    }
    case 'eventos': {
      const { data } = await supabase.from('events').select('title, category, status, starts_at, ends_at, venue, organizer').is('deleted_at', null).order('starts_at')
      rows = data ?? []
      break
    }
    case 'visitantes': {
      const { data } = await supabase.from('visitor_stats').select('year, month, national_visitors, foreign_visitors').order('year').order('month')
      rows = data ?? []
      break
    }
    default:
      return NextResponse.json({ error: 'Reporte no existe' }, { status: 404 })
  }

  // La exportación queda registrada (trazabilidad); se usa el log de servidor por ser audit_logs solo-trigger.
  console.info(JSON.stringify({ event: 'report.export', report: tipo, user: user!.email, rows: rows.length }))

  const date = new Date().toISOString().slice(0, 10)
  return new NextResponse(toCsv(rows), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="reporte-${tipo}-${date}.csv"`,
      'Cache-Control': 'private, no-store',
    },
  })
}
