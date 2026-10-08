import { STATUS_LABELS } from '@/lib/domain'

const COLORS: Record<string, string> = {
  PUBLICADO: 'bg-green-100 text-green-800',
  ACTIVO: 'bg-green-100 text-green-800',
  APROBADO: 'bg-emerald-100 text-emerald-800',
  BORRADOR: 'bg-stone-200 text-stone-700',
  REGISTRADO: 'bg-stone-200 text-stone-700',
  EN_REVISION: 'bg-blue-100 text-blue-800',
  EN_EVALUACION: 'bg-blue-100 text-blue-800',
  OBSERVADO: 'bg-amber-100 text-amber-800',
  SUSPENDIDO: 'bg-red-100 text-red-800',
  CANCELADO: 'bg-red-100 text-red-800',
  ARCHIVADO: 'bg-stone-300 text-stone-700',
  FINALIZADO: 'bg-stone-300 text-stone-700',
}

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${COLORS[status] ?? 'bg-stone-200'}`}>
      {STATUS_LABELS[status] ?? status}
    </span>
  )
}
