import { fechaLima, NOMBRES_MES } from '@/lib/calendario-mes'

const MES_CORTO = (iso: string) => NOMBRES_MES[Number(fechaLima(iso).slice(5, 7)) - 1].slice(0, 3)
const DIA = (iso: string) => Number(fechaLima(iso).slice(8))

/** Bloque con el día y el mes de un evento (o el rango), como en el calendario de Stitch. */
export function BloqueFecha({ inicio, fin, grande = false }: { inicio: string; fin: string | null; grande?: boolean }) {
  const mismoDia = !fin || fechaLima(inicio) === fechaLima(fin)
  const mismoMes = fin && fechaLima(inicio).slice(0, 7) === fechaLima(fin).slice(0, 7)
  return (
    <span className={`flex shrink-0 flex-col items-center justify-center rounded-xl bg-brand-500 text-white ${grande ? 'h-24 min-w-24 px-3' : 'h-16 min-w-16 px-2'}`}>
      <span className="text-xs uppercase">{MES_CORTO(inicio)}{!mismoDia && !mismoMes && `–${MES_CORTO(fin!)}`}</span>
      <span className={`font-display font-semibold leading-none ${grande ? 'text-4xl' : 'text-2xl'}`}>
        {DIA(inicio)}{!mismoDia && `–${DIA(fin!)}`}
      </span>
    </span>
  )
}
