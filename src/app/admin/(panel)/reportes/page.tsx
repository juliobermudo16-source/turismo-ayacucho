import { can, requirePermission } from '@/lib/auth'

const REPORTS = [
  { key: 'prestadores', title: 'Prestadores turísticos', text: 'Todos los prestadores con tipo, RUC, estado y ubicación.' },
  { key: 'atractivos', title: 'Atractivos turísticos', text: 'Inventario de atractivos con categoría, estado y coordenadas.' },
  { key: 'eventos', title: 'Eventos', text: 'Agenda completa con fechas, lugar y estado.' },
  { key: 'visitantes', title: 'Visitantes por mes', text: 'Estadística mensual de visitantes nacionales y extranjeros (demo).' },
]

export default async function ReportsPage() {
  const user = await requirePermission('reports.view')
  const canExport = can(user, 'reports.export')
  return (
    <div>
      <h1 className="text-2xl font-bold">Reportes</h1>
      <p className="text-sm text-muted">Exportación CSV (compatible con Excel). PDF y reportes avanzados: fase posterior.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {REPORTS.map((r) => (
          <div key={r.key} className="rounded-xl border border-line bg-white p-5">
            <h2 className="font-semibold">{r.title}</h2>
            <p className="mt-1 text-sm text-muted">{r.text}</p>
            {canExport ? (
              <a href={`/admin/reportes/${r.key}`} className="btn-primary mt-4" download>Descargar CSV</a>
            ) : (
              <p className="mt-4 text-xs text-muted">Requiere el permiso reports.export.</p>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
