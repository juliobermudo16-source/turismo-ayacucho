import type { Metadata } from 'next'
import Link from 'next/link'
import { enlaceGoogleCalendar } from '@/lib/calendario'
import { claveMes, construirMes, DIAS_SEMANA, fechaLima, leerMes, mesVecino, NOMBRES_MES, rangoMes } from '@/lib/calendario-mes'
import { EVENT_CATEGORIES } from '@/lib/domain'
import { formatDateRange, listEvents, listEventsBetween } from '@/lib/public-data'

export const revalidate = 300

export const metadata: Metadata = {
  title: 'Calendario anual de festividades de Ayacucho',
  description: 'Festividades religiosas, culturales y agropecuarias de las provincias de Ayacucho, listas para agregar a tu calendario.',
  alternates: { canonical: '/eventos' },
}

/** Filtros como en el prototipo de Stitch, sobre las categorías del sistema. */
const FILTROS = [
  { clave: '', etiqueta: 'Todos', categorias: [] as string[] },
  { clave: 'religioso', etiqueta: 'Religioso', categorias: ['FESTIVIDAD'] },
  { clave: 'cultural', etiqueta: 'Cultural', categorias: ['CULTURA', 'FESTIVAL', 'ARTESANIA', 'GASTRONOMIA'] },
  { clave: 'agropecuario', etiqueta: 'Agropecuario y ferias', categorias: ['FERIA'] },
]

const COLOR: Record<string, string> = {
  FESTIVIDAD: 'bg-brand-500 text-white',
  CULTURA: 'bg-andes-600 text-white',
  FESTIVAL: 'bg-amber-200 text-amber-900',
  FERIA: 'bg-green-100 text-green-900',
}
const MES_CORTO = (iso: string) => NOMBRES_MES[Number(fechaLima(iso).slice(5, 7)) - 1].slice(0, 3)
const DIA = (iso: string) => Number(fechaLima(iso).slice(8))

function BloqueFecha({ inicio, fin, grande = false }: { inicio: string; fin: string | null; grande?: boolean }) {
  const mismoDia = !fin || fechaLima(inicio) === fechaLima(fin)
  const mismoMes = fin && fechaLima(inicio).slice(0, 7) === fechaLima(fin).slice(0, 7)
  return (
    <span className={`flex shrink-0 flex-col items-center justify-center rounded-xl bg-brand-500 text-white ${grande ? 'h-24 w-24' : 'h-16 min-w-16 px-2'}`}>
      <span className="text-xs uppercase">{MES_CORTO(inicio)}{!mismoDia && !mismoMes && `–${MES_CORTO(fin!)}`}</span>
      <span className={`font-display font-semibold leading-none ${grande ? 'text-4xl' : 'text-2xl'}`}>
        {DIA(inicio)}{!mismoDia && `–${DIA(fin!)}`}
      </span>
    </span>
  )
}

export default async function EventsPage({ searchParams }: PageProps<'/eventos'>) {
  const sp = await searchParams
  const filtro = FILTROS.find((f) => f.clave === sp.tipo) ?? FILTROS[0]
  const { anio, mes } = leerMes(typeof sp.mes === 'string' ? sp.mes : undefined)
  const { desde, hasta } = rangoMes(anio, mes)

  const [todos, delMes] = await Promise.all([listEvents({ upcomingOnly: true }), listEventsBetween(desde, hasta)])
  const pasa = (c: string) => filtro.categorias.length === 0 || filtro.categorias.includes(c)
  const proximos = todos.filter((e) => pasa(e.category))
  const destacado = proximos[0]
  const semanas = construirMes(anio, mes, delMes.filter((e) => pasa(e.category)))
  const hoy = fechaLima(new Date())
  const anterior = mesVecino(anio, mes, -1)
  const siguiente = mesVecino(anio, mes, 1)
  const enlace = (cambios: { tipo?: string; mes?: string }) => {
    const u = new URLSearchParams()
    const tipo = cambios.tipo ?? filtro.clave
    const m = cambios.mes ?? (typeof sp.mes === 'string' ? sp.mes : '')
    if (tipo) u.set('tipo', tipo)
    if (m) u.set('mes', m)
    const s = u.toString()
    return s ? `/eventos?${s}` : '/eventos'
  }

  return (
    <>
      <section className="bg-crema">
        <div className="mx-auto max-w-6xl px-4 pb-10 pt-8">
          <nav aria-label="Ruta de navegación" className="text-xs">
            <Link href="/" className="text-muted hover:underline">Inicio</Link> <span className="text-muted">›</span>{' '}
            <span className="font-semibold text-brand-600">Calendario de eventos</span>
          </nav>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-6">
            <div>
              <h1 className="max-w-lg font-display text-4xl font-semibold leading-tight sm:text-5xl">Calendario anual de festividades</h1>
              <p className="mt-3 max-w-xl text-muted">
                Celebraciones religiosas, culturales y agropecuarias de las provincias de Ayacucho, listas para sincronizar con tu calendario.
              </p>
            </div>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por tipo">
              {FILTROS.map((f) => (
                <Link key={f.clave} href={enlace({ tipo: f.clave })} aria-current={f.clave === filtro.clave}
                  className={`rounded-full px-4 py-1.5 text-sm font-semibold ${f.clave === filtro.clave ? 'bg-brand-500 text-white' : 'bg-white text-ink hover:bg-brand-50'}`}>
                  {f.etiqueta}
                </Link>
              ))}
            </div>
          </div>

          {destacado && (
            <article className="mt-8 flex flex-col gap-6 rounded-2xl border border-line bg-white p-6 shadow-sm md:flex-row md:items-center">
              <BloqueFecha inicio={destacado.starts_at} fin={destacado.ends_at} grande />
              <div className="flex-1">
                <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">Próximo evento · {EVENT_CATEGORIES[destacado.category as keyof typeof EVENT_CATEGORIES]}</p>
                <h2 className="mt-1 font-display text-3xl font-semibold">{destacado.title}</h2>
                <p className="mt-1 text-sm text-muted">{formatDateRange(destacado.starts_at, destacado.ends_at)}{destacado.venue && ` · ${destacado.venue}`}</p>
                {destacado.description && <p className="mt-2 line-clamp-2 text-muted">{destacado.description.split('\n')[0]}</p>}
                <div className="mt-4 flex flex-wrap gap-3">
                  <a href={enlaceGoogleCalendar(destacado)} target="_blank" rel="noopener noreferrer" className="btn-primary">Agregar a Google Calendar</a>
                  <a href={`/eventos/${destacado.slug}/ics`} className="btn-secondary">Descargar .ics</a>
                  <Link href={`/eventos/${destacado.slug}`} className="btn-secondary">Ver detalle</Link>
                </div>
              </div>
            </article>
          )}
        </div>
      </section>

      {/* Vista mensual */}
      <section className="mx-auto max-w-6xl px-4 py-12">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-3xl font-semibold capitalize">{NOMBRES_MES[mes - 1]} {anio}</h2>
          <div className="flex gap-2">
            <Link href={enlace({ mes: claveMes(anterior.anio, anterior.mes) })} className="btn-secondary" aria-label="Mes anterior">← {NOMBRES_MES[anterior.mes - 1]}</Link>
            <Link href={enlace({ mes: '' })} className="btn-secondary">Hoy</Link>
            <Link href={enlace({ mes: claveMes(siguiente.anio, siguiente.mes) })} className="btn-secondary" aria-label="Mes siguiente">{NOMBRES_MES[siguiente.mes - 1]} →</Link>
          </div>
        </div>
        <div className="mt-6 overflow-hidden rounded-2xl border border-line bg-white">
          <div className="grid grid-cols-7 bg-stone-50 text-center text-xs font-semibold uppercase text-muted">
            {DIAS_SEMANA.map((d) => <div key={d} className="py-2">{d}</div>)}
          </div>
          {semanas.map((semana, i) => (
            <div key={i} className="grid grid-cols-7 border-t border-line">
              {semana.map((dia) => (
                <div key={dia.fecha} className={`min-h-24 border-l border-line p-1.5 first:border-l-0 sm:min-h-28 ${dia.delMes ? '' : 'bg-stone-50/70 text-muted'}`}>
                  <span className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs ${dia.fecha === hoy ? 'bg-brand-500 font-bold text-white' : ''}`}>{dia.dia}</span>
                  <ul className="mt-1 space-y-1">
                    {dia.eventos.map((e) => (
                      <li key={e.slug}>
                        <Link href={`/eventos/${e.slug}`} title={e.title}
                          className={`block truncate rounded px-1.5 py-0.5 text-[11px] font-semibold ${COLOR[e.category] ?? 'bg-stone-200 text-ink'}`}>
                          {e.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          ))}
        </div>
      </section>

      {/* Calendario completo */}
      <section className="bg-crema py-14">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="font-display text-3xl font-semibold">Calendario completo por fecha</h2>
          {proximos.length === 0 ? (
            <p className="mt-4 text-muted">No hay eventos próximos de este tipo.</p>
          ) : (
            <ul className="mt-6 grid gap-4 md:grid-cols-2">
              {proximos.map((e) => (
                <li key={e.id}>
                  <Link href={`/eventos/${e.slug}`} className="flex h-full gap-4 rounded-2xl border border-line bg-white p-5 shadow-sm transition hover:shadow-md">
                    <BloqueFecha inicio={e.starts_at} fin={e.ends_at} />
                    <span>
                      <span className="text-xs font-semibold text-andes-700">{e.venue}</span>
                      <span className="mt-0.5 block font-display text-xl font-semibold">{e.title}</span>
                      {e.description && <span className="mt-1 line-clamp-2 block text-sm text-muted">{e.description.split('\n')[0]}</span>}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-6 text-xs text-muted">
            Las fechas siguen el calendario festivo tradicional; las móviles (Carnaval y Semana Santa) se calcularon para el año correspondiente. Confirma el programa con la municipalidad o la DIRCETUR antes de viajar.
          </p>
        </div>
      </section>
    </>
  )
}
