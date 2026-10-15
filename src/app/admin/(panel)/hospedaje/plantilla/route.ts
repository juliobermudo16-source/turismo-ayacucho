import { NextResponse } from 'next/server'
import { can, getCurrentUser } from '@/lib/auth'
import { generarPlantillaHospedaje } from '@/lib/hospedaje-csv'

export async function GET() {
  const user = await getCurrentUser()
  if (!can(user, 'statistics.manage')) return NextResponse.json({ error: 'No autorizado' }, { status: 403 })

  const buffer = await generarPlantillaHospedaje()
  return new NextResponse(buffer, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': 'attachment; filename="plantilla-hospedaje.xlsx"',
      'Cache-Control': 'private, no-store',
    },
  })
}
