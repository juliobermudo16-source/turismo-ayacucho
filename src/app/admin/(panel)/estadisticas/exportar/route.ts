import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { can, getCurrentUser } from '@/lib/auth'
import { generarExportacion } from '@/lib/estadisticas'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  const user = await getCurrentUser()
  if (!can(user, 'reports.export')) return NextResponse.json({ error: 'No autorizado' }, { status: 403 })

  const anio = z.coerce.number().int().min(2000).max(2100).safeParse(request.nextUrl.searchParams.get('anio'))
  if (!anio.success) return NextResponse.json({ error: 'Año inválido' }, { status: 400 })

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('estadisticas_visitantes')
    .select('recurso, anio, mes, local_count, exonerados, nacionales, extranjeros, total, fuente')
    .eq('anio', anio.data)
    .order('recurso')
    .order('mes')
  if (error) return NextResponse.json({ error: 'No se pudo consultar' }, { status: 500 })

  const buffer = await generarExportacion(data ?? [], anio.data)
  return new NextResponse(buffer, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="visitantes-${anio.data}.xlsx"`,
      'Cache-Control': 'private, no-store',
    },
  })
}
