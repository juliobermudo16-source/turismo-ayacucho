import Image from 'next/image'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Icono } from '@/components/admin/Icono'
import { StatusBadge } from '@/components/StatusBadge'
import { can, requirePermission } from '@/lib/auth'
import { ATTRACTION_STATUSES, STATUS_LABELS } from '@/lib/domain'
import { createClient } from '@/lib/supabase/server'
import { PROVINCIAS } from '@/lib/territorio'

const POR_PAGINA = 8
const URL_EXPORTAR = '/admin/reportes/atractivos'

// Recursos de «estadisticas_visitantes» que corresponden a un atractivo del catálogo.
// Solo se muestran cifras de visitantes cuando hay registros reales del recurso.
const RECURSO_DE_ATRACTIVO: Record<string, string> = {
  'santuario-historico-pampa-de-ayacucho': 'Santuario Pampa de Ayacucho',
  'reserva-nacional-pampa-galeras': 'Galeras Pampa',
}

const COLOR_CATEGORIA: Record<string, string> = {
  arqueologico: 'bg-amber-50 text-amber-800 ring-amber-200',
  historico: 'bg-brand-50 text-brand-700 ring-brand-100',
  natural: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  religioso: 'bg-violet-50 text-violet-800 ring-violet-200',
  artesanal: 'bg-sky-50 text-sky-800 ring-sky-200',
}

const texto = (v: unknown) => (typeof v === 'string' ? v : '')

export default async function AdminAttractionsPage({ searchParams }: PageProps<'/admin/atractivos'>) {
  const user = await requirePermission('attractions.view')
  const sp = await searchParams
  const estado = (ATTRACTION_STATUSES as readonly string[]).includes(texto(sp.estado)) ? texto(sp.estado) : ''
  const provincia = PROVINCIAS.some((p) => p.nombre === texto(sp.provincia)) ? texto(sp.provincia) : ''
  const categoria = /^\d+$/.test(texto(sp.categoria)) ? texto(sp.categoria) : ''
  const q = texto(sp.q).slice(0, 80)
  const pagina = Math.max(1, Number.parseInt(texto(sp.pagina), 10) || 1)

  const supabase = await createClient()
  let query = supabase
    .from('attractions')
    .select('id, name, slug, status, district, province, cover_image_url, featured, updated_at, categories(name, slug)', { count: 'exact' })
    .is('deleted_at', null)
    .order('updated_at', { ascending: false })
    .range((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA - 1)
  if (estado) query = query.eq('status', estado)
  if (provincia) query = query.eq('province', provincia)
  if (categoria) query = query.eq('category_id', Number(categoria))
  const limpio = q.replace(/[%_,()"\\*]/g, '').trim()
  if (limpio) query = query.or(`name.ilike.%${limpio}%,district.ilike.%${limpio}%,province.ilike.%${limpio}%`)

  const [{ data: rows, count, error }, { count: publicados }, { data: categorias }, { data: visitas }] = await Promise.all([
    query,
    supabase.from('attractions').select('id', { count: 'exact', head: true }).is('deleted_at', null).eq('status', 'PUBLICADO'),
    supabase.from('categories').select('id, name').eq('scope', 'ATTRACTION').order('name'),
    supabase.from('estadisticas_visitantes').select('recurso, anio, mes, total').in('recurso', Object.values(RECURSO_DE_ATRACTIVO)),
  ])

  // Visitantes del año más reciente con registros, por recurso
  const anioVisitas = visitas?.length ? Math.max(...visitas.map((v) => v.anio)) : null
  const visitantes = new Map<string, { total: number; meses: number }>()
  for (const v of visitas ?? []) {
    if (v.anio !== anioVisitas) continue
    const acc = visitantes.get(v.recurso) ?? { total: 0, meses: 0 }
    visitantes.set(v.recurso, { total: acc.total + (v.total ?? 0), meses: acc.meses + 1 })
  }

  const total = count ?? 0
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA))
  const hayFiltros = Boolean(q || estado || provincia || categoria)
  const enlace = (p: number) => {
    const params = new URLSearchParams()
    if (q) params.set('q', q)
    if (categoria) params.set('categoria', categoria)
    if (provincia) params.set('provincia', provincia)
    if (estado) params.set('estado', estado)
    if (p > 1) params.set('pagina', String(p))
    const s = params.toString()
    return `/admin/atractivos${s ? `?${s}` : ''}`
  }
  // Página fuera de rango (p. ej. tras filtrar): volver a la primera
  if (error?.code === 'PGRST103' && pagina > 1) redirect(enlace(1))

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">Catálogo</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-ink sm:text-4xl">Atractivos turísticos</h1>
          <p className="mt-1 max-w-xl text-sm text-muted">
            Recursos y destinos de la región Ayacucho: {publicados ?? 0} publicados en el portal.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {can(user, 'reports.export') && (
            // Descarga de un Route Handler (CSV): enlace normal, no navegación del cliente
            <a href={URL_EXPORTAR} download className="btn border border-andes-600 bg-white text-andes-700 hover:bg-emerald-50">
              <Icono nombre="descargar" className="h-4 w-4" /> Exportar listado
            </a>
          )}
          {can(user, 'attractions.create') && (
            <Link href="/admin/atractivos/nuevo" className="btn-primary">
              <Icono nombre="mas" className="h-4 w-4" /> Nuevo atractivo
            </Link>
          )}
        </div>
      </header>

      {sp.ok && <p role="status" className="rounded-xl bg-green-50 p-3 text-sm text-green-800">Atractivo {String(sp.ok)} correctamente.</p>}

      <form className="grid gap-3 rounded-2xl border border-line bg-white p-4 shadow-sm md:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))_auto]">
        <div className="relative">
          <Icono nombre="buscar" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input name="q" defaultValue={q} placeholder="Buscar por nombre, distrito o provincia…" className="field pl-9!" aria-label="Buscar" />
        </div>
        <select name="categoria" defaultValue={categoria} className="field" aria-label="Categoría">
          <option value="">Todas las categorías</option>
          {(categorias ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select name="provincia" defaultValue={provincia} className="field" aria-label="Provincia">
          <option value="">Todas las provincias</option>
          {PROVINCIAS.map((p) => <option key={p.nombre} value={p.nombre}>{p.nombre}</option>)}
        </select>
        <select name="estado" defaultValue={estado} className="field" aria-label="Estado">
          <option value="">Todos los estados</option>
          {ATTRACTION_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
        </select>
        <div className="flex gap-2">
          <button className="btn-secondary flex-1">Filtrar</button>
          {hayFiltros && <Link href="/admin/atractivos" className="btn text-muted hover:text-ink">Limpiar</Link>}
        </div>
      </form>

      <ul className="space-y-3">
        {(rows ?? []).map((r) => {
          const recurso = RECURSO_DE_ATRACTIVO[r.slug]
          const v = recurso ? visitantes.get(recurso) : undefined
          const esIA = r.cover_image_url?.includes('/ia-stitch/')
          return (
            <li key={r.id} className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-4 shadow-sm transition hover:shadow-md sm:flex-row sm:items-center">
              <div className="relative h-40 w-full shrink-0 overflow-hidden rounded-xl bg-stone-100 sm:h-24 sm:w-32">
                {r.cover_image_url ? (
                  <Image src={r.cover_image_url} alt="" fill sizes="(min-width: 640px) 128px, 100vw" className="object-cover" />
                ) : (
                  <span className="grid h-full place-items-center text-stone-400" title="Sin fotografía"><Icono nombre="foto" className="h-7 w-7" /></span>
                )}
                {esIA && <span className="absolute bottom-1 left-1 rounded bg-ink/75 px-1.5 py-0.5 text-[10px] font-semibold text-white" title="Imagen ilustrativa (IA)">IA</span>}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  {r.categories && (
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${COLOR_CATEGORIA[r.categories.slug] ?? 'bg-stone-100 text-stone-700 ring-stone-200'}`}>
                      {r.categories.name}
                    </span>
                  )}
                  <StatusBadge status={r.status} />
                  {r.featured && <span className="rounded-full bg-inca-oro/15 px-2.5 py-0.5 text-xs font-semibold text-amber-800">★ Destacado</span>}
                </div>
                <h2 className="mt-1.5 truncate font-display text-xl font-semibold text-ink">{r.name}</h2>
                <p className="mt-0.5 flex items-center gap-1 text-sm text-muted">
                  <Icono nombre="lugar" className="h-3.5 w-3.5 shrink-0" />
                  {[r.district, r.province].filter((x, i, arr) => x && arr.indexOf(x) === i).join(', ') || 'Sin ubicación registrada'}
                </p>
              </div>

              {v && (
                <div className="shrink-0 text-left sm:text-right" title={`Registros de ${v.meses} meses de ${anioVisitas}`}>
                  <p className="text-xs font-medium text-muted">Visitantes {anioVisitas}</p>
                  <p className="text-lg font-bold tabular-nums text-ink">{v.total.toLocaleString('es-PE')}</p>
                </div>
              )}

              <div className="flex shrink-0 items-center gap-1 border-t border-line pt-3 sm:border-0 sm:pt-0">
                {can(user, 'attractions.update') && (
                  <Link href={`/admin/atractivos/${r.id}`} className="grid h-9 w-9 place-items-center rounded-lg text-ink hover:bg-brand-50 hover:text-brand-700" aria-label={`Editar ${r.name}`} title="Editar">
                    <Icono nombre="lapiz" className="h-4.5 w-4.5" />
                  </Link>
                )}
                {r.status === 'PUBLICADO' && (
                  <Link href={`/atractivos/${r.slug}`} className="grid h-9 w-9 place-items-center rounded-lg text-ink hover:bg-brand-50 hover:text-brand-700" aria-label={`Ver ${r.name} en el portal`} title="Ver en el portal">
                    <Icono nombre="ojo" className="h-4.5 w-4.5" />
                  </Link>
                )}
              </div>
            </li>
          )
        })}
        {rows?.length === 0 && (
          <li className="rounded-2xl border border-dashed border-line bg-white p-10 text-center text-sm text-muted">
            {hayFiltros ? 'Ningún atractivo coincide con los filtros.' : 'Aún no hay atractivos registrados.'}
          </li>
        )}
      </ul>

      {total > 0 && (
        <nav aria-label="Paginación" className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5 text-sm">
          <p className="text-muted">
            Mostrando {(pagina - 1) * POR_PAGINA + 1}–{Math.min(pagina * POR_PAGINA, total)} de {total} atractivos
          </p>
          {paginas > 1 && (
            <div className="flex items-center gap-1">
              {pagina > 1
                ? <Link href={enlace(pagina - 1)} className="btn-secondary px-3!">Anterior</Link>
                : <span className="btn-secondary px-3! opacity-50" aria-disabled>Anterior</span>}
              {Array.from({ length: paginas }, (_, i) => i + 1).map((p) => (
                <Link key={p} href={enlace(p)} aria-current={p === pagina ? 'page' : undefined}
                  className={`grid h-9 w-9 place-items-center rounded-lg font-semibold ${p === pagina ? 'bg-brand-500 text-white' : 'text-ink hover:bg-stone-100'}`}>
                  {p}
                </Link>
              ))}
              {pagina < paginas
                ? <Link href={enlace(pagina + 1)} className="btn-secondary px-3!">Siguiente</Link>
                : <span className="btn-secondary px-3! opacity-50" aria-disabled>Siguiente</span>}
            </div>
          )}
        </nav>
      )}
    </div>
  )
}
