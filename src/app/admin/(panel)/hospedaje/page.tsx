import { requirePermission } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { ImportForm } from './ImportForm'

const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Set', 'Oct', 'Nov', 'Dic']
const fmt = (n: number | null) => (n === null ? '—' : n.toLocaleString('es-PE'))

export default async function HospedajePage({ searchParams }: PageProps<'/admin/hospedaje'>) {
  await requirePermission('statistics.manage')
  const sp = await searchParams
  const supabase = await createClient()

  // Con statistics.manage la política también deja ver los grupos ocultos (solo para contar).
  const { data: filas } = await supabase
    .from('estadisticas_hospedaje')
    .select('anio, mes, provincia, tipo, establecimientos, publicable, arribos, arribos_extranjeros, pernoctaciones')
    .order('anio', { ascending: false })
    .order('mes')
    .order('provincia')
  const anios = [...new Set((filas ?? []).map((f) => f.anio))]
  const anio = Number(sp.anio) || anios[0]
  const delAnio = (filas ?? []).filter((f) => f.anio === anio)
  const publicables = delAnio.filter((f) => f.publicable)

  const arribosPorMes = Array.from({ length: 12 }, (_, i) => publicables.filter((f) => f.mes === i + 1).reduce((a, f) => a + (f.arribos ?? 0), 0))

  return (
    <div>
      <h1 className="text-2xl font-bold">Hospedaje: agregados mensuales</h1>
      <p className="mt-1 text-sm text-muted">
        Solo se guardan totales por provincia, mes y tipo de alojamiento. Los grupos con menos de 5 establecimientos no muestran cifras.
      </p>

      <section className="mt-6 rounded-xl border border-line bg-white p-6">
        <h2 className="text-lg font-bold">Subir formulario anonimizado</h2>
        <a href="/admin/hospedaje/plantilla" className="btn-secondary mt-4 inline-block">Descargar plantilla (.xlsx)</a>
        <div className="mt-4">
          <ImportForm />
        </div>
      </section>

      {anios.length > 0 && (
        <section className="mt-8">
          <nav className="flex gap-2 text-sm" aria-label="Año">
            {anios.map((a) => (
              <a key={a} href={`/admin/hospedaje?anio=${a}`} className={a === anio ? 'btn-primary' : 'btn-secondary'}>{a}</a>
            ))}
          </nav>
          <div className="mt-4 overflow-x-auto rounded-xl border border-line bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-stone-100 text-xs uppercase text-muted">
                <tr>
                  <th className="p-3">Mes</th><th className="p-3">Provincia</th><th className="p-3">Tipo</th>
                  <th className="p-3 text-right">Establec.</th><th className="p-3 text-right">Arribos</th>
                  <th className="p-3 text-right">Extranj.</th><th className="p-3 text-right">Pernoctaciones</th>
                </tr>
              </thead>
              <tbody>
                {delAnio.map((f, i) => (
                  <tr key={i} className="border-t border-line">
                    <td className="p-3">{MESES[f.mes - 1]}</td>
                    <td className="p-3">{f.provincia}</td>
                    <td className="p-3">{f.tipo}</td>
                    <td className="p-3 text-right">{f.establecimientos}</td>
                    <td className="p-3 text-right">{f.publicable ? fmt(f.arribos) : 'Oculto (menos de 5)'}</td>
                    <td className="p-3 text-right">{fmt(f.arribos_extranjeros)}</td>
                    <td className="p-3 text-right">{fmt(f.pernoctaciones)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-sm text-muted">
            Arribos publicables por mes: {arribosPorMes.map((v, i) => `${MESES[i]} ${v.toLocaleString('es-PE')}`).filter((_, i) => arribosPorMes[i] > 0).join(' · ') || 'sin datos'}
          </p>
        </section>
      )}
    </div>
  )
}
