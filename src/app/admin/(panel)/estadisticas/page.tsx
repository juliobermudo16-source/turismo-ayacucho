import Link from 'next/link'
import { can, requirePermission } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { ImportForm } from './ImportForm'

export default async function EstadisticasPage({ searchParams }: PageProps<'/admin/estadisticas'>) {
  const me = await requirePermission('dashboard.view')
  const sp = await searchParams
  const supabase = await createClient()

  const { data: anios } = await supabase.from('estadisticas_visitantes').select('anio').order('anio', { ascending: false })
  const aniosDisponibles = [...new Set((anios ?? []).map((a) => a.anio))]
  const anio = Number(sp.anio) || aniosDisponibles[0] || new Date().getFullYear()

  const { data: filas } = await supabase
    .from('estadisticas_visitantes')
    .select('recurso, mes, local_count, exonerados, nacionales, extranjeros, total, fuente')
    .eq('anio', anio)
    .order('recurso')
    .order('mes')

  const puedeImportar = can(me, 'statistics.manage')
  const puedeExportar = can(me, 'reports.export')

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Estadísticas de visitantes</h1>
        <div className="flex flex-wrap gap-2">
          {puedeExportar && <a href={`/admin/estadisticas/exportar?anio=${anio}`} className="btn-secondary">Exportar {anio} (Excel)</a>}
          {puedeImportar && <a href="/admin/estadisticas/plantilla" className="btn-secondary">Descargar plantilla</a>}
        </div>
      </div>
      <p className="mt-1 text-sm text-muted">Datos oficiales de la DIRCETUR y el MINCETUR. Cada fila lleva su fuente.</p>

      {aniosDisponibles.length > 1 && (
        <nav className="mt-4 flex gap-2 text-sm" aria-label="Año">
          {aniosDisponibles.map((a) => (
            <Link key={a} href={`/admin/estadisticas?anio=${a}`} className={a === anio ? 'btn-primary' : 'btn-secondary'}>{a}</Link>
          ))}
        </nav>
      )}

      <div className="mt-6 overflow-x-auto rounded-xl border border-line bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-stone-100 text-xs uppercase text-muted">
            <tr>
              <th className="p-3">Recurso</th><th className="p-3">Mes</th>
              <th className="p-3 text-right">Local</th><th className="p-3 text-right">Exon.</th>
              <th className="p-3 text-right">Nac.</th><th className="p-3 text-right">Extr.</th>
              <th className="p-3 text-right">Total</th><th className="p-3">Fuente</th>
            </tr>
          </thead>
          <tbody>
            {(filas ?? []).map((f, i) => (
              <tr key={i} className="border-t border-line">
                <td className="p-3">{f.recurso}</td>
                <td className="p-3">{f.mes}</td>
                <td className="p-3 text-right">{f.local_count.toLocaleString('es-PE')}</td>
                <td className="p-3 text-right">{f.exonerados.toLocaleString('es-PE')}</td>
                <td className="p-3 text-right">{f.nacionales.toLocaleString('es-PE')}</td>
                <td className="p-3 text-right">{f.extranjeros.toLocaleString('es-PE')}</td>
                <td className="p-3 text-right font-semibold">{f.total.toLocaleString('es-PE')}</td>
                <td className="p-3 text-xs text-muted">{f.fuente}</td>
              </tr>
            ))}
            {(filas ?? []).length === 0 && (
              <tr><td colSpan={8} className="p-6 text-center text-muted">No hay datos para {anio}.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {puedeImportar && (
        <section className="mt-10 rounded-xl border border-line bg-white p-6">
          <h2 className="text-lg font-bold">Importar desde Excel</h2>
          <p className="mt-1 text-sm text-muted">
            Usa la plantilla (botón arriba). El sistema revisa todas las filas antes de guardar: si una tiene error, no se guarda nada.
          </p>
          <div className="mt-4">
            <ImportForm />
          </div>
        </section>
      )}
    </div>
  )
}
