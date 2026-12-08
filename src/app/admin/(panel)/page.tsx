import Link from 'next/link'
import { getCurrentUser, can } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

const COLORES = ['bg-brand-500', 'bg-andes-600', 'bg-inca-oro', 'bg-cielo', 'bg-stone-500']
/** Pasajeros del aeropuerto, enero–abril 2026 (hoja AEROPUERTO de la DIRCETUR). No son turistas. */
const AEROPUERTO_PASAJEROS_2026 = 135548
const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Set', 'Oct', 'Nov', 'Dic']

type CountFilter = { status?: string | string[]; types?: string[]; fromDate?: string }

/** Conteo con RLS: cada rol solo cuenta lo que puede ver. */
async function count(table: 'attractions' | 'providers' | 'events', f: CountFilter = {}) {
  const supabase = await createClient()
  let q = supabase.from(table).select('id', { count: 'exact', head: true }).is('deleted_at', null)
  if (typeof f.status === 'string') q = q.eq('status', f.status)
  if (Array.isArray(f.status)) q = q.in('status', f.status)
  if (f.types) q = q.in('type', f.types)
  if (f.fromDate) q = q.gte('starts_at', f.fromDate)
  const { count } = await q
  return count ?? 0
}

export default async function DashboardPage({ searchParams }: PageProps<'/admin'>) {
  const user = (await getCurrentUser())!
  const sp = await searchParams
  const supabase = await createClient()

  const { data: aniosData } = await supabase.from('estadisticas_visitantes').select('anio').order('anio', { ascending: false })
  const anios = [...new Set((aniosData ?? []).map((a) => a.anio))]
  const anio = Number(sp.anio) || anios[0] || new Date().getFullYear()

  const { data: filas } = await supabase
    .from('estadisticas_visitantes')
    .select('recurso, mes, total')
    .eq('anio', anio)
    .order('recurso')
    .order('mes')

  // Matriz recurso × mes con los totales reales
  const recursos = [...new Set((filas ?? []).map((f) => f.recurso))]
  const porRecurso = recursos.map((nombre) => {
    const meses = Array.from({ length: 12 }, (_, i) => (filas ?? []).find((f) => f.recurso === nombre && f.mes === i + 1)?.total ?? null)
    return { nombre, meses, total: meses.reduce<number>((a, b) => a + (b ?? 0), 0) }
  })
  const totalAnio = porRecurso.reduce((a, r) => a + r.total, 0)
  const mesesConDatos = Array.from({ length: 12 }, (_, i) => i).filter((i) => porRecurso.some((r) => r.meses[i] !== null))
  const maxMes = Math.max(1, ...mesesConDatos.map((i) => porRecurso.reduce((a, r) => a + (r.meses[i] ?? 0), 0)))

  const [attractions, published, providers, active, pending, lodging, food, agencies, guides, events, upcoming] = await Promise.all([
    can(user, 'attractions.view') ? count('attractions') : null,
    count('attractions', { status: 'PUBLICADO' }),
    can(user, 'providers.view') ? count('providers') : null,
    count('providers', { status: 'ACTIVO' }),
    can(user, 'providers.view') ? count('providers', { status: ['REGISTRADO', 'EN_EVALUACION', 'OBSERVADO'] }) : null,
    count('providers', { status: 'ACTIVO', types: ['HOTEL', 'HOSTAL', 'ALOJAMIENTO'] }),
    count('providers', { status: 'ACTIVO', types: ['RESTAURANTE'] }),
    count('providers', { status: 'ACTIVO', types: ['AGENCIA', 'OPERADOR'] }),
    count('providers', { status: 'ACTIVO', types: ['GUIA'] }),
    count('events'),
    count('events', { status: 'PUBLICADO', fromDate: new Date().toISOString() }),
  ])

  const cards: [string, number | null, string?][] = [
    [`Visitantes ${anio}`, totalAnio, `${recursos.length} recursos con registros`],
    ['Atractivos', attractions, `${published} publicados`],
    ['Prestadores', providers, `${active} activos`],
    ['Solicitudes por evaluar', pending],
    ['Alojamientos activos', lodging],
    ['Restaurantes activos', food],
    ['Agencias/operadores', agencies],
    ['Guías', guides],
    ['Eventos', events, `${upcoming} próximos`],
  ]

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-sm text-muted">Bienvenido, {user.fullName || user.email}.</p>
        </div>
        <Link href="/admin/estadisticas" className="btn-secondary">Ver y cargar estadísticas</Link>
      </div>
      {sp.ok === 'contrasena' && (
        <p role="status" className="mt-4 rounded-md bg-green-50 p-3 text-sm text-green-900">
          Contraseña guardada. Úsala la próxima vez que inicies sesión.
        </p>
      )}
      {sp.denied && (
        <p role="alert" className="mt-4 rounded-md bg-amber-50 p-3 text-sm text-amber-900">
          No tiene el permiso <code>{String(sp.denied)}</code> para acceder a esa sección.
        </p>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.filter(([, v]) => v !== null).map(([label, value, extra]) => (
          <div key={label} className="rounded-xl border border-line bg-white p-5">
            <p className="text-sm text-muted">{label}</p>
            <p className="mt-1 text-3xl font-bold">{value!.toLocaleString('es-PE')}</p>
            {extra && <p className="text-xs text-muted">{extra}</p>}
          </div>
        ))}
      </div>

      <section className="mt-8 rounded-xl border border-line bg-white p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-semibold">Visitantes por mes — {anio}</h2>
          {anios.length > 1 && (
            <nav className="flex gap-2 text-xs" aria-label="Año">
              {anios.map((a) => (
                <Link key={a} href={`/admin?anio=${a}`} className={a === anio ? 'font-bold text-brand-600' : 'text-muted hover:underline'}>{a}</Link>
              ))}
            </nav>
          )}
        </div>

        {porRecurso.length === 0 ? (
          <p className="mt-6 text-sm text-muted">Aún no hay datos cargados para {anio}.</p>
        ) : (
          <>
            <div className="mt-2 flex flex-wrap gap-4 text-xs">
              {porRecurso.map((r, i) => (
                <span key={r.nombre} className="flex items-center gap-1">
                  <span className={`h-3 w-3 rounded-sm ${COLORES[i % COLORES.length]}`} /> {r.nombre}: {r.total.toLocaleString('es-PE')}
                </span>
              ))}
            </div>
            <div className="mt-4 flex h-56 items-end gap-2" role="img" aria-label={`Visitantes por mes en ${anio}`}>
              {Array.from({ length: 12 }, (_, m) => (
                <div key={m} className="flex flex-1 flex-col items-center gap-1">
                  <div className="flex w-full flex-col-reverse justify-start overflow-hidden rounded-t" style={{ height: '200px' }}>
                    {porRecurso.map((r, i) => {
                      const v = r.meses[m]
                      if (v === null) return null
                      return (
                        <div
                          key={r.nombre}
                          className={COLORES[i % COLORES.length]}
                          style={{ height: `${(v / maxMes) * 200}px` }}
                          title={`${r.nombre}: ${v.toLocaleString('es-PE')}`}
                        />
                      )
                    })}
                  </div>
                  <span className="text-xs text-muted">{MESES[m]}</span>
                </div>
              ))}
            </div>
            <p className="mt-4 text-xs text-muted">
              Los meses sin datos aparecen vacíos, no en cero. Fuente de cada cifra: el registro de la DIRCETUR o el MINCETUR (ver la sección Estadísticas).
            </p>
          </>
        )}
        {anio === 2026 && (
          <p className="mt-2 text-xs text-muted">
            Aeropuerto Alfredo Mendívil Duarte: {AEROPUERTO_PASAJEROS_2026.toLocaleString('es-PE')} pasajeros (llegadas y salidas) de enero a abril de 2026. No se suma a los visitantes.
          </p>
        )}
      </section>

      <div className="mt-6 flex flex-wrap gap-3">
        {can(user, 'attractions.create') && <Link href="/admin/atractivos/nuevo" className="btn-primary">Nuevo atractivo</Link>}
        {can(user, 'providers.create') && <Link href="/admin/prestadores/nuevo" className="btn-secondary">Registrar prestador</Link>}
        {can(user, 'events.create') && <Link href="/admin/eventos/nuevo" className="btn-secondary">Nuevo evento</Link>}
        <Link href="/mapa" className="btn-secondary">Ver mapa público</Link>
      </div>
    </div>
  )
}
