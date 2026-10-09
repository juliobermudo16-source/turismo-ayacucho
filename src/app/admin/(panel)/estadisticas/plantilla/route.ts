import { NextResponse } from 'next/server'
import { can, getCurrentUser } from '@/lib/auth'
import { generarPlantilla } from '@/lib/estadisticas'

export async function GET() {
  const user = await getCurrentUser()
  if (!can(user, 'statistics.manage')) return NextResponse.json({ error: 'No autorizado' }, { status: 403 })

  const buffer = await generarPlantilla()
  return new NextResponse(buffer, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': 'attachment; filename="plantilla-estadisticas.xlsx"',
      'Cache-Control': 'private, no-store',
    },
  })
}
