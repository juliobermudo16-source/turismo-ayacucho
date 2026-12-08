import Link from 'next/link'
import { Icono, type NombreIcono } from '@/components/admin/Icono'
import { getCurrentUser, can } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

const COLORES = ['bg-brand-500', 'bg-andes-600', 'bg-inca-oro', 'bg-cielo', 'bg-stone-500']
/** Pasajeros del aeropuerto, enero–abril 2026 (hoja AEROPUERTO de la DIRCETUR). No son turistas. */
const AEROPUERTO_PASAJEROS_2026 = 135548
const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Set', 'Oct', 'Nov', 'Dic']
const MESES_LARGOS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Setiembre', 'Octubre', 'Noviembre', 'Diciembre']

type Tarjeta = { etiqueta: string; valor: number | null; extra?: string; icono: NombreIcono; tono: string }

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
  const porRecurso = recursos.map((nombre, i) => {
    const meses = Array.from({ length: 12 }, (_, m) => (filas ?? []).find((f) => f.recurso === nombre && f.mes === m + 1)?.total ?? null)
    return { nombre, meses, total: meses.reduce<number>((a, b) => a + (b ?? 0), 0), color: COLORES[i % COLORES.length] }
  })
  const filtro = typeof sp.recurso === 'string' && recursos.includes(sp.recurso) ? sp.recurso : ''
  const visibles = filtro ? porRecurso.filter((r) => r.nombre === filtro) : porRecurso
  const totalAnio = porRecurso.reduce((a, r) => a + r.total, 0)
  const maxMes = Math.max(1, ...Array.from({ length: 12 }, (_, m) => visibles.reduce((a, r) => a + (r.meses[m] ?? 0), 0)))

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

  const cards: Tarjeta[] = [
    { etiqueta: `Visitantes ${anio}`, valor: totalAnio, extra: `${recursos.length} recursos con registros`, icono: 'grupo', tono: 'bg-amber-50 border-amber-100 text-amber-600' },
    { etiqueta: 'Atractivos', valor: attractions, extra: `${published} publicados`, icono: 'lugar', tono: 'bg-orange-50 border-orange-100 text-brand-500' },
    { etiqueta: 'Prestadores', valor: providers, extra: `${active} activos`, icono: 'edificio', tono: 'bg-emerald-50 border-emerald-100 text-emerald-600' },
    { etiqueta: 'Solicitudes por evaluar', valor: pending, icono: 'portapapeles', tono: 'bg-sky-50 border-sky-100 text-sky-600' },
    { etiqueta: 'Alojamientos activos', valor: lodging, icono: 'cama', tono: 'bg-indigo-50 border-indigo-100 text-indigo-600' },
    { etiqueta: 'Restaurantes activos', valor: food, icono: 'plato', tono: 'bg-rose-50 border-rose-100 text-rose-600' },
    { etiqueta: 'Agencias/operadores', valor: agencies, icono: 'mundo', tono: 'bg-teal-50 border-teal-100 text-teal-600' },
    { etiqueta: 'Guías', valor: guides, icono: 'persona', tono: 'bg-purple-50 border-purple-100 text-purple-600' },
    { etiqueta: 'Eventos', valor: events, extra: `${upcoming} próximos`, icono: 'calendario', tono: 'bg-amber-50 border-amber-100 text-amber-600' },
  ]

  const enlaceAnio = (a: number, r = filtro) => `/admin?anio=${a}${r ? `&recurso=${encodeURIComponent(r)}` : ''}`

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-stone-900 sm:text-4xl">Dashboard</h1>
          <p className="mt-1 text-sm text-stone-600">Bienvenido, <span className="font-medium text-stone-800">{user.fullName || user.email}</span>.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/admin/estadisticas" className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700 shadow-sm transition hover:border-stone-300 hover:bg-stone-50">
            <Icono nombre="barras" className="h-4 w-4 text-stone-500" />
            Ver y cargar estadísticas
          </Link>
          {can(user, 'attractions.create') && (
            <Link href="/admin/atractivos/nuevo" className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-brand-500/25 transition hover:bg-brand-600">
              <Icono nombre="mas" className="h-4 w-4" grosor={2.5} />
              Nuevo atractivo
            </Link>
          )}
        </div>
      </header>

      {sp.ok === 'contrasena' && (
        <p role="status" className="rounded-xl bg-green-50 p-3 text-sm text-green-900">
          Contraseña guardada. Úsala la próxima vez que inicies sesión.
        </p>
      )}
      {sp.denied && (
        <p role="alert" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
          No tiene el permiso <code>{String(sp.denied)}</code> para acceder a esa sección.
        </p>
      )}

      <section aria-label="Indicadores" className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {cards.filter((c) => c.valor !== null).map((c) => (
          <article key={c.etiqueta} className="flex items-start justify-between gap-4 rounded-2xl border border-stone-200/80 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md motion-reduce:transform-none">
            <div>
              <p className="text-sm font-medium text-stone-500">{c.etiqueta}</p>
              <p className="mt-1.5 text-3xl font-bold tracking-tight text-stone-900">{c.valor!.toLocaleString('es-PE')}</p>
              {c.extra && <p className="mt-2 text-xs text-stone-500">{c.extra}</p>}
            </div>
            <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${c.tono}`}>
              <Icono nombre={c.icono} className="h-5 w-5" grosor={2} />
            </span>
          </article>
        ))}
      </section>

      <section aria-labelledby="titulo-grafico" className="rounded-2xl border border-stone-200/80 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 border-b border-stone-100 pb-5 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 id="titulo-grafico" className="text-lg font-bold text-stone-900">Visitantes por mes — {anio}</h2>
            {anios.length > 1 && (
              <nav className="mt-1 flex gap-3 text-xs" aria-label="Año">
                {anios.map((a) => (
                  <Link key={a} href={enlaceAnio(a)} aria-current={a === anio ? 'page' : undefined} className={a === anio ? 'font-bold text-brand-600' : 'text-stone-500 hover:underline'}>{a}</Link>
                ))}
              </nav>
            )}
            {porRecurso.length > 0 && (
              <ul className="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-stone-600">
                {porRecurso.map((r) => (
                  <li key={r.nombre} className="flex items-center gap-2">
                    <span className={`inline-block h-2.5 w-2.5 rounded-full ${r.color}`} />
                    <span>{r.nombre}: <strong className="text-stone-900">{r.total.toLocaleString('es-PE')}</strong></span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-2.5">
            {recursos.length > 1 && (
              <details className="relative">
                <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50">
                  <Icono nombre="ajustes" className="h-3.5 w-3.5 text-stone-500" grosor={2} />
                  {filtro ? 'Recurso: 1' : 'Filtrar recurso'}
                </summary>
                <ul className="absolute right-0 z-20 mt-2 w-64 rounded-xl border border-stone-200 bg-white p-1.5 text-sm shadow-lg">
                  <li><Link href={enlaceAnio(anio, '')} className={`block rounded-lg px-3 py-2 hover:bg-stone-50 ${!filtro ? 'font-semibold text-brand-600' : ''}`}>Todos los recursos</Link></li>
                  {recursos.map((r) => (
                    <li key={r}><Link href={enlaceAnio(anio, r)} className={`block rounded-lg px-3 py-2 hover:bg-stone-50 ${filtro === r ? 'font-semibold text-brand-600' : ''}`}>{r}</Link></li>
                  ))}
                </ul>
              </details>
            )}
            {can(user, 'reports.export') && porRecurso.length > 0 && (
              <a href={`/admin/estadisticas/exportar?anio=${anio}`} className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50">
                <Icono nombre="descargar" className="h-3.5 w-3.5 text-stone-500" grosor={2} />
                Exportar Excel
              </a>
            )}
          </div>
        </div>

        {porRecurso.length === 0 ? (
          <p className="mt-6 text-sm text-stone-500">Aún no hay datos cargados para {anio}.</p>
        ) : (
          <div className="relative mt-6">
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-4 flex h-64 flex-col justify-between">
              <div className="w-full border-b border-dashed border-stone-100" />
              <div className="w-full border-b border-dashed border-stone-100" />
              <div className="w-full border-b border-dashed border-stone-100" />
              <div className="w-full border-b border-stone-200" />
            </div>
            <div className="relative z-10 grid grid-cols-12 gap-1.5 pt-4 sm:gap-3" role="img" aria-label={`Visitantes por mes en ${anio}`}>
              {Array.from({ length: 12 }, (_, m) => {
                const valores = visibles.map((r) => ({ r, v: r.meses[m] })).filter((x) => x.v !== null)
                const suma = valores.reduce((a, x) => a + (x.v ?? 0), 0)
                return (
                  <div key={m} className="group relative flex flex-col items-center">
                    <div className="flex h-64 w-full items-end justify-center">
                      {valores.length > 0 && (
                        <div className="flex w-full max-w-[44px] flex-col-reverse overflow-hidden rounded-t-md shadow-sm transition group-hover:brightness-105" style={{ height: `${Math.max(2, (suma / maxMes) * 100)}%` }}>
                          {valores.map(({ r, v }) => (
                            <div key={r.nombre} className={r.color} style={{ height: `${suma ? ((v ?? 0) / suma) * 100 : 0}%` }} />
                          ))}
                        </div>
                      )}
                    </div>
                    <span className={`mt-2.5 text-[11px] font-medium ${valores.length ? 'text-stone-500' : 'text-stone-400'}`}>{MESES[m]}</span>
                    {valores.length > 0 && (
                      <div className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 w-max -translate-x-1/2 translate-y-1 rounded-lg bg-ink px-2.5 py-2 text-[11px] text-stone-300 opacity-0 shadow-lg transition group-hover:translate-y-0 group-hover:opacity-100">
                        <p className="mb-1 font-semibold text-white">{MESES_LARGOS[m]} {anio}</p>
                        {valores.map(({ r, v }) => (
                          <p key={r.nombre}>{r.nombre}: <strong className="text-white">{v!.toLocaleString('es-PE')}</strong></p>
                        ))}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}

        <div className="mt-5 space-y-1 border-t border-stone-100 pt-4 text-xs leading-relaxed text-stone-500">
          {porRecurso.length > 0 && (
            <p>Los meses sin datos aparecen vacíos, no en cero. Fuente de cada cifra: el registro de la DIRCETUR o el MINCETUR (ver la sección Estadísticas).</p>
          )}
          {anio === 2026 && (
            <p>
              Aeropuerto Alfredo Mendívil Duarte: <strong className="font-semibold text-stone-700">{AEROPUERTO_PASAJEROS_2026.toLocaleString('es-PE')} pasajeros</strong> (llegadas y salidas) de enero a abril de 2026. No se suma a los visitantes.
            </p>
          )}
        </div>
      </section>

      <nav aria-label="Accesos rápidos" className="flex flex-wrap gap-3 text-sm">
        {can(user, 'providers.create') && <Link href="/admin/prestadores/nuevo" className="btn-secondary rounded-xl">Registrar prestador</Link>}
        {can(user, 'events.create') && <Link href="/admin/eventos/nuevo" className="btn-secondary rounded-xl">Nuevo evento</Link>}
        <Link href="/mapa" className="btn-secondary rounded-xl">Ver mapa público</Link>
      </nav>
    </div>
  )
}
