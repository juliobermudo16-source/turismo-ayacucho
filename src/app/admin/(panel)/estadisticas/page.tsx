import Link from 'next/link'
import { Icono, type NombreIcono } from '@/components/admin/Icono'
import { can, requirePermission } from '@/lib/auth'
import {
  AEROPUERTO_PASAJEROS_2026, MESES_CORTOS, MESES_LARGOS, porcentaje, rangoMeses, resumirVisitantes, type ResumenRecurso,
} from '@/lib/indicadores'
import { createClient } from '@/lib/supabase/server'
import { ImportForm } from './ImportForm'

const TONOS = [
  { barra: 'bg-brand-500', suave: 'bg-brand-100', chip: 'bg-brand-50 text-brand-700' },
  { barra: 'bg-andes-600', suave: 'bg-emerald-100', chip: 'bg-emerald-50 text-andes-700' },
  { barra: 'bg-amber-500', suave: 'bg-amber-100', chip: 'bg-amber-50 text-amber-800' },
] as const

const PROCEDENCIA = [
  { clave: 'nacionales', etiqueta: 'Nacionales', detalle: 'Visitantes peruanos', color: 'bg-brand-500' },
  { clave: 'extranjeros', etiqueta: 'Extranjeros', detalle: 'Visitantes de otros países', color: 'bg-andes-600' },
  { clave: 'locales', etiqueta: 'Locales', detalle: 'Registrados con tarifa local', color: 'bg-amber-500' },
  { clave: 'exonerados', etiqueta: 'Exonerados', detalle: 'Ingreso exonerado de pago', color: 'bg-stone-400' },
] as const

const fmt = (n: number) => n.toLocaleString('es-PE')
const texto = (v: unknown) => (typeof v === 'string' ? v : '')

function Variacion({ valor }: { valor: number | null }) {
  if (valor == null) return null
  const sube = valor >= 0
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${sube ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}
      title="Frente a los mismos meses del año anterior">
      {sube ? '+' : ''}{valor.toFixed(1)} %
    </span>
  )
}

function BarrasMensuales({ recurso, mes, tono }: { recurso: ResumenRecurso; mes?: number; tono: (typeof TONOS)[number] }) {
  const max = Math.max(1, ...recurso.meses.map((v) => v ?? 0))
  return (
    <div className="mt-5" aria-hidden>
      <div className="flex h-20 items-end gap-1">
        {recurso.meses.map((v, i) => (
          <div key={i} className="flex h-full flex-1 flex-col justify-end" title={v == null ? `${MESES_LARGOS[i]}: sin registro` : `${MESES_LARGOS[i]}: ${fmt(v)}`}>
            {v == null
              ? <div className="h-1 rounded-sm border-t border-dashed border-stone-300" />
              : <div className={`rounded-t-sm ${mes && mes !== i + 1 ? tono.suave : tono.barra}`} style={{ height: `${Math.max(4, (v / max) * 100)}%` }} />}
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex gap-1 text-[10px] text-muted">
        {MESES_CORTOS.map((m, i) => <span key={m} className={`flex-1 text-center ${mes === i + 1 ? 'font-bold text-ink' : ''}`}>{m.charAt(0)}</span>)}
      </div>
    </div>
  )
}

export default async function EstadisticasPage({ searchParams }: PageProps<'/admin/estadisticas'>) {
  const me = await requirePermission('dashboard.view')
  const sp = await searchParams
  const supabase = await createClient()

  const { data: aniosData } = await supabase.from('estadisticas_visitantes').select('anio').order('anio', { ascending: false })
  const aniosDisponibles = [...new Set((aniosData ?? []).map((a) => a.anio))]
  const anio = aniosDisponibles.includes(Number(sp.anio)) ? Number(sp.anio) : aniosDisponibles[0] ?? new Date().getFullYear()

  // Año elegido y el anterior (solo para comparar los mismos meses)
  const { data: filasData } = await supabase
    .from('estadisticas_visitantes')
    .select('recurso, anio, mes, local_count, exonerados, nacionales, extranjeros, total, fuente, updated_at')
    .in('anio', [anio, anio - 1])
    .order('recurso')
    .order('mes')
  const filas = filasData ?? []

  const recursosDelAnio = [...new Set(filas.filter((f) => f.anio === anio).map((f) => f.recurso))].sort((a, b) => a.localeCompare(b, 'es'))
  const recurso = recursosDelAnio.includes(texto(sp.recurso)) ? texto(sp.recurso) : ''
  const mesNum = Number(sp.mes)
  const mes = Number.isInteger(mesNum) && mesNum >= 1 && mesNum <= 12 ? mesNum : undefined
  const vista = sp.vista === 'tabla' ? 'tabla' : 'cuadricula'

  const filtradas = recurso ? filas.filter((f) => f.recurso === recurso) : filas
  const { recursos, totales, mesesConDatos } = resumirVisitantes(filtradas, anio, mes)
  const mesesDelAnio = [...new Set(filas.filter((f) => f.anio === anio).map((f) => f.mes))].sort((a, b) => a - b)
  const ultimaCarga = filas.filter((f) => f.anio === anio).reduce<string | null>((max, f) => (!max || f.updated_at > max ? f.updated_at : max), null)
  const fuentes = [...new Set(recursos.flatMap((r) => r.fuentes))]

  const puedeImportar = can(me, 'statistics.manage')
  const puedeExportar = can(me, 'reports.export')
  const periodo = mes ? `${MESES_LARGOS[mes - 1].toLowerCase()} de ${anio}` : `${rangoMeses(mesesConDatos)} ${anio}`

  const enlace = (cambios: Record<string, string | undefined>) => {
    const p = new URLSearchParams()
    const actual: Record<string, string | undefined> = { anio: String(anio), mes: mes ? String(mes) : undefined, recurso: recurso || undefined, vista: vista === 'tabla' ? 'tabla' : undefined, ...cambios }
    Object.entries(actual).forEach(([k, v]) => { if (v) p.set(k, v) })
    return `/admin/estadisticas?${p.toString()}`
  }

  const tarjetas: { etiqueta: string; valor: string; extra: string; icono: NombreIcono; tono: string }[] = [
    { etiqueta: `Visitantes ${mes ? MESES_LARGOS[mes - 1].toLowerCase() : anio}`, valor: fmt(totales.total), extra: mes ? `Registros de ${anio}` : `${mesesConDatos.length} meses con registro (${rangoMeses(mesesConDatos)})`, icono: 'grupo', tono: 'bg-brand-50 text-brand-700' },
    { etiqueta: 'Visitantes extranjeros', valor: fmt(totales.extranjeros), extra: `${porcentaje(totales.extranjeros, totales.total)} % del total del periodo`, icono: 'mundo', tono: 'bg-emerald-50 text-andes-700' },
    { etiqueta: 'Recursos con registro', valor: String(recursos.length), extra: recurso ? 'Filtrado por recurso' : `Puntos de control con datos en ${anio}`, icono: 'lugar', tono: 'bg-amber-50 text-amber-800' },
  ]
  if (anio === 2026) {
    tarjetas.push({ etiqueta: 'Pasajeros del aeropuerto', valor: fmt(AEROPUERTO_PASAJEROS_2026), extra: 'Llegadas y salidas, ene–abr 2026. No se suman a los visitantes.', icono: 'avion', tono: 'bg-sky-50 text-sky-800' })
  } else {
    tarjetas.push({ etiqueta: 'Visitantes nacionales', valor: fmt(totales.nacionales), extra: `${porcentaje(totales.nacionales, totales.total)} % del total del periodo`, icono: 'persona', tono: 'bg-sky-50 text-sky-800' })
  }

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">Visitantes</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-ink sm:text-4xl">Estadísticas y flujo turístico</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            Visitantes registrados en recursos turísticos de Ayacucho, cargados desde las hojas de cálculo de la DIRCETUR y el MINCETUR. Cada registro conserva su fuente.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {puedeExportar && (
            <a href={`/admin/estadisticas/exportar?anio=${anio}`} className="btn border border-andes-600 bg-white text-andes-700 hover:bg-emerald-50">
              <Icono nombre="descargar" className="h-4 w-4" /> Exportar {anio} (Excel)
            </a>
          )}
          {puedeImportar && (
            <a href="#importar" className="btn-primary"><Icono nombre="subir" className="h-4 w-4" /> Cargar registro mensual</a>
          )}
        </div>
      </header>

      <form className="flex flex-wrap items-end gap-3 rounded-2xl border border-line bg-white p-4 shadow-sm">
        <label className="text-xs font-semibold text-muted">
          Año
          <select name="anio" defaultValue={anio} className="field mt-1 min-w-24">
            {aniosDisponibles.map((a) => <option key={a} value={a}>{a}</option>)}
            {aniosDisponibles.length === 0 && <option value={anio}>{anio}</option>}
          </select>
        </label>
        <label className="text-xs font-semibold text-muted">
          Mes
          <select name="mes" defaultValue={mes ?? ''} className="field mt-1 min-w-32">
            <option value="">Todos</option>
            {mesesDelAnio.map((m) => <option key={m} value={m}>{MESES_LARGOS[m - 1]}</option>)}
          </select>
        </label>
        <label className="text-xs font-semibold text-muted">
          Recurso
          <select name="recurso" defaultValue={recurso} className="field mt-1 min-w-48">
            <option value="">Todos</option>
            {recursosDelAnio.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </label>
        {vista === 'tabla' && <input type="hidden" name="vista" value="tabla" />}
        <button className="btn-secondary">Aplicar</button>
        <div className="ml-auto flex rounded-xl bg-stone-100 p-1 text-sm font-semibold" role="group" aria-label="Vista">
          <Link href={enlace({ vista: undefined })} aria-current={vista === 'cuadricula' ? 'true' : undefined}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 ${vista === 'cuadricula' ? 'bg-brand-500 text-white shadow-sm' : 'text-muted hover:text-ink'}`}>
            <Icono nombre="cuadricula" className="h-4 w-4" /> Cuadrícula
          </Link>
          <Link href={enlace({ vista: 'tabla' })} aria-current={vista === 'tabla' ? 'true' : undefined}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 ${vista === 'tabla' ? 'bg-brand-500 text-white shadow-sm' : 'text-muted hover:text-ink'}`}>
            <Icono nombre="tabla" className="h-4 w-4" /> Tabla
          </Link>
        </div>
      </form>

      {recursos.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line bg-white p-10 text-center text-sm text-muted">
          No hay registros de visitantes para {anio}.{puedeImportar && ' Puedes cargarlos con la plantilla al final de la página.'}
        </p>
      ) : (
        <>
          <section aria-label="Indicadores" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {tarjetas.map((t) => (
              <div key={t.etiqueta} className="rounded-2xl border border-line bg-white p-5 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-medium text-muted">{t.etiqueta}</p>
                  <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${t.tono}`}><Icono nombre={t.icono} className="h-4.5 w-4.5" /></span>
                </div>
                <p className="mt-2 font-display text-3xl font-bold tabular-nums text-ink">{t.valor}</p>
                <p className="mt-1 text-xs leading-relaxed text-muted">{t.extra}</p>
              </div>
            ))}
          </section>

          {vista === 'cuadricula' ? (
            <section aria-labelledby="titulo-recursos">
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                <h2 id="titulo-recursos" className="font-display text-2xl font-semibold text-ink">Flujo por recurso turístico</h2>
                <p className="text-sm text-muted">{periodo}</p>
              </div>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {recursos.map((r, i) => {
                  const tono = TONOS[i % TONOS.length]
                  return (
                    <article key={r.nombre} className="flex flex-col rounded-2xl border border-line bg-white p-5 shadow-sm">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="font-display text-xl font-semibold leading-snug text-ink">{r.nombre}</h3>
                        <Variacion valor={r.variacion} />
                      </div>
                      <p className="mt-3 font-display text-3xl font-bold tabular-nums text-ink">{fmt(r.total)}</p>
                      <p className="text-sm text-muted">visitantes registrados{mes ? ` en ${MESES_LARGOS[mes - 1].toLowerCase()}` : ''}</p>
                      <BarrasMensuales recurso={r} mes={mes} tono={tono} />
                      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-1 border-t border-line pt-3 text-xs">
                        {PROCEDENCIA.map((p) => (
                          <div key={p.clave} className="flex justify-between gap-2">
                            <dt className="text-muted">{p.etiqueta}</dt>
                            <dd className="font-semibold tabular-nums text-ink">{fmt(r[p.clave])}</dd>
                          </div>
                        ))}
                      </dl>
                    </article>
                  )
                })}
              </div>
            </section>
          ) : (
            <section aria-labelledby="titulo-tabla">
              <h2 id="titulo-tabla" className="mb-4 font-display text-2xl font-semibold text-ink">Registros mensuales</h2>
              <div className="overflow-x-auto rounded-2xl border border-line bg-white shadow-sm">
                <table className="w-full text-left text-sm">
                  <thead className="bg-stone-50 text-xs uppercase tracking-wide text-muted">
                    <tr>
                      <th className="p-3">Recurso</th><th className="p-3">Mes</th>
                      <th className="p-3 text-right">Locales</th><th className="p-3 text-right">Exon.</th>
                      <th className="p-3 text-right">Nac.</th><th className="p-3 text-right">Extr.</th>
                      <th className="p-3 text-right">Total</th><th className="p-3">Fuente</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtradas.filter((f) => f.anio === anio && (!mes || f.mes === mes)).map((f) => (
                      <tr key={`${f.recurso}-${f.mes}`} className="border-t border-line">
                        <td className="p-3 font-medium">{f.recurso}</td>
                        <td className="p-3">{MESES_LARGOS[f.mes - 1]}</td>
                        <td className="p-3 text-right tabular-nums">{fmt(f.local_count)}</td>
                        <td className="p-3 text-right tabular-nums">{fmt(f.exonerados)}</td>
                        <td className="p-3 text-right tabular-nums">{fmt(f.nacionales)}</td>
                        <td className="p-3 text-right tabular-nums">{fmt(f.extranjeros)}</td>
                        <td className="p-3 text-right font-semibold tabular-nums">{fmt(f.total)}</td>
                        <td className="p-3 text-xs text-muted">{f.fuente}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="border-t-2 border-line bg-stone-50 font-semibold">
                    <tr>
                      <td className="p-3" colSpan={2}>Total del periodo</td>
                      <td className="p-3 text-right tabular-nums">{fmt(totales.locales)}</td>
                      <td className="p-3 text-right tabular-nums">{fmt(totales.exonerados)}</td>
                      <td className="p-3 text-right tabular-nums">{fmt(totales.nacionales)}</td>
                      <td className="p-3 text-right tabular-nums">{fmt(totales.extranjeros)}</td>
                      <td className="p-3 text-right tabular-nums">{fmt(totales.total)}</td>
                      <td />
                    </tr>
                  </tfoot>
                </table>
              </div>
            </section>
          )}

          <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <section aria-labelledby="titulo-procedencia" className="rounded-2xl border border-line bg-white p-6 shadow-sm">
              <h2 id="titulo-procedencia" className="font-display text-xl font-semibold text-ink">Visitantes por tipo de ingreso</h2>
              <p className="mt-1 text-sm text-muted">
                Según el boleto registrado en cada recurso, {periodo}. Los registros no indican el país ni la región de origen.
              </p>
              <div className="mt-5 flex h-3 overflow-hidden rounded-full bg-stone-100" role="img"
                aria-label={PROCEDENCIA.map((p) => `${p.etiqueta}: ${porcentaje(totales[p.clave], totales.total)} %`).join(', ')}>
                {PROCEDENCIA.map((p) => (
                  <div key={p.clave} className={p.color} style={{ width: `${totales.total ? (totales[p.clave] / totales.total) * 100 : 0}%` }} />
                ))}
              </div>
              <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                {PROCEDENCIA.map((p) => (
                  <li key={p.clave} className="flex items-center gap-3 rounded-xl bg-stone-50 p-3">
                    <span className={`h-3 w-3 shrink-0 rounded-full ${p.color}`} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-ink">{p.etiqueta}</span>
                      <span className="block text-xs text-muted">{p.detalle}</span>
                    </span>
                    <span className="text-right">
                      <span className="block font-display text-lg font-bold tabular-nums text-ink">{porcentaje(totales[p.clave], totales.total)} %</span>
                      <span className="block text-xs tabular-nums text-muted">{fmt(totales[p.clave])}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            <aside aria-labelledby="titulo-fuentes" className="rounded-2xl border border-line bg-crema p-6">
              <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.15em] text-brand-600">
                <Icono nombre="documento" className="h-4 w-4" /> Fuente de los datos
              </p>
              <h2 id="titulo-fuentes" className="mt-2 font-display text-xl font-semibold text-ink">DIRCETUR Ayacucho y MINCETUR</h2>
              <ul className="mt-3 space-y-2 text-xs leading-relaxed text-stone-700">
                {fuentes.map((f) => <li key={f} className="flex gap-2"><span aria-hidden className="text-brand-500">•</span>{f}</li>)}
              </ul>
              <p className="mt-3 text-xs text-muted">Las cifras se copian tal como figuran en las hojas; esta plataforma no las estima ni las completa.</p>
              {ultimaCarga && (
                <p className="mt-4 flex justify-between border-t border-line pt-3 text-xs text-muted">
                  <span>Última carga</span>
                  <span className="font-semibold text-ink">{new Date(ultimaCarga).toLocaleDateString('es-PE', { timeZone: 'America/Lima', dateStyle: 'long' })}</span>
                </p>
              )}
            </aside>
          </div>
        </>
      )}

      {puedeImportar && (
        <section id="importar" aria-labelledby="titulo-importar" className="scroll-mt-6 rounded-2xl border border-line bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 id="titulo-importar" className="font-display text-xl font-semibold text-ink">Cargar registros desde Excel</h2>
              <p className="mt-1 max-w-2xl text-sm text-muted">
                Usa la plantilla. El sistema revisa todas las filas antes de guardar: si una tiene error, no se guarda nada. Si un recurso y mes ya existen, se actualizan.
              </p>
            </div>
            <a href="/admin/estadisticas/plantilla" className="btn-secondary"><Icono nombre="descargar" className="h-4 w-4" /> Descargar plantilla</a>
          </div>
          <div className="mt-5">
            <ImportForm />
          </div>
        </section>
      )}
    </div>
  )
}
