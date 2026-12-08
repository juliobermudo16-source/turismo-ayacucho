'use client'

import Link from 'next/link'
import { useEffect, useState, type ReactNode } from 'react'
import { AdminForm, BotonGuardar, Field, SLUG_HINT } from '@/components/admin/Form'
import { Icono, type NombreIcono } from '@/components/admin/Icono'
import { ATTRACTION_STATUSES, CONSERVATION, DIFFICULTIES, STATUS_LABELS } from '@/lib/domain'
import type { Tables } from '@/lib/database.types'
import { PROVINCIAS } from '@/lib/territorio'
import type { FormState } from '@/lib/validation'

const opts = (values: readonly string[]) => Object.fromEntries(values.map((v) => [v, STATUS_LABELS[v] ?? v.charAt(0) + v.slice(1).toLowerCase().replace('_', ' ')]))

const DESCRIPCION_ESTADO: Record<string, string> = {
  BORRADOR: 'Se guarda en el panel; no aparece en el portal.',
  EN_REVISION: 'Listo para que un técnico o director lo revise y publique.',
  PUBLICADO: 'Visible para todos los visitantes del portal.',
  SUSPENDIDO: 'Oculto temporalmente del portal (cierre, obras, clima).',
  ARCHIVADO: 'Retirado del catálogo; se conserva el historial.',
}

const PROVINCIA_OPCIONES = Object.fromEntries(PROVINCIAS.map((p) => [p.nombre, p.nombre]))

// El límite del servidor es 4 MB para todo el envío; se deja margen para los textos.
const MAX_FOTO = 3.9 * 1024 * 1024

function Seccion({ numero, icono, titulo, descripcion, children, tono = 'brand' }: {
  numero: number; icono: NombreIcono; titulo: string; descripcion?: string; children: ReactNode; tono?: 'brand' | 'andes'
}) {
  return (
    <section aria-labelledby={`seccion-${numero}`} className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-7">
      <header className="mb-6 flex items-start gap-3 border-b border-line pb-5">
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${tono === 'andes' ? 'bg-emerald-50 text-andes-700' : 'bg-brand-50 text-brand-700'}`}>
          <Icono nombre={icono} className="h-5 w-5" />
        </span>
        <div>
          <h2 id={`seccion-${numero}`} className="font-display text-xl font-semibold text-ink">{numero}. {titulo}</h2>
          {descripcion && <p className="mt-0.5 text-sm text-muted">{descripcion}</p>}
        </div>
      </header>
      {children}
    </section>
  )
}

/** Resumen con contador de caracteres. */
function CampoResumen({ defaultValue, error }: { defaultValue?: string | null; error?: string }) {
  const [largo, setLargo] = useState(defaultValue?.length ?? 0)
  return (
    <div className="md:col-span-2">
      <div className="flex items-baseline justify-between">
        <label htmlFor="summary" className="label">Descripción corta</label>
        <span className={`text-xs tabular-nums ${largo > 300 ? 'text-red-700' : 'text-muted'}`} aria-live="polite">{largo} / 300</span>
      </div>
      <textarea id="summary" name="summary" rows={2} maxLength={300} defaultValue={defaultValue ?? ''} onChange={(e) => setLargo(e.target.value.length)}
        aria-invalid={Boolean(error)} aria-describedby={error ? 'summary-error' : 'summary-hint'} className="field" />
      {error
        ? <p id="summary-error" className="mt-1 text-xs text-red-700">{error}</p>
        : <p id="summary-hint" className="mt-1 text-xs text-muted">Aparece en las tarjetas y en los resultados de búsqueda.</p>}
    </div>
  )
}

/** Selector de foto con vista previa antes de guardar. */
function CampoFoto({ actual }: { actual?: string | null }) {
  const [vista, setVista] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => () => { if (vista) URL.revokeObjectURL(vista) }, [vista])

  const imagen = vista ?? actual
  return (
    <div className="space-y-4">
      <label htmlFor="cover" className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-brand-200 bg-brand-50/40 px-6 py-8 text-center transition hover:border-brand-500 hover:bg-brand-50 focus-within:ring-2 focus-within:ring-brand-500/30">
        <span className="grid h-12 w-12 place-items-center rounded-full bg-white text-brand-600 shadow-sm"><Icono nombre="subir" className="h-5 w-5" /></span>
        <span className="text-sm font-semibold text-ink">{actual ? 'Reemplazar la fotografía principal' : 'Elegir la fotografía principal'}</span>
        <span className="text-xs text-muted">JPG, PNG o WebP, horizontal (4:3 o 16:10), menos de 4 MB.</span>
        <input id="cover" name="cover" type="file" accept="image/jpeg,image/png,image/webp" className="sr-only"
          aria-describedby={error ? 'cover-error' : undefined}
          onChange={(e) => {
            const archivo = e.target.files?.[0]
            setError(null)
            if (!archivo) { setVista(null); return }
            if (archivo.size > MAX_FOTO) {
              e.target.value = ''
              setVista(null)
              setError('La imagen debe pesar menos de 4 MB. Redúcela antes de subirla.')
              return
            }
            setVista(URL.createObjectURL(archivo))
          }} />
      </label>
      {error && <p id="cover-error" role="alert" className="text-xs text-red-700">{error}</p>}
      {imagen && (
        <figure className="relative w-full max-w-xs overflow-hidden rounded-xl border border-line">
          {/* eslint-disable-next-line @next/next/no-img-element -- vista previa local (blob:) o portada ya guardada */}
          <img src={imagen} alt="" className="aspect-[4/3] w-full object-cover" />
          <figcaption className="absolute left-2 top-2 rounded-md bg-ink/80 px-2 py-0.5 text-xs font-semibold text-white">
            {vista ? 'Nueva portada (sin guardar)' : 'Portada actual'}
          </figcaption>
        </figure>
      )}
    </div>
  )
}

export function AttractionForm({
  action, attraction, categories, canPublish,
}: {
  action: (prev: FormState, fd: FormData) => Promise<FormState>
  attraction?: Tables<'attractions'>
  categories: { id: number; name: string }[]
  canPublish: boolean
}) {
  const a = attraction
  const statuses = canPublish ? ATTRACTION_STATUSES : (['BORRADOR', 'EN_REVISION'] as const)
  // Si ya está publicado y el usuario no puede publicar, se conserva el estado actual
  const statusOptions = opts(a && !statuses.includes(a.status as never) ? [...statuses, a.status] : statuses)
  const estadoActual = a?.status ?? 'BORRADOR'

  return (
    <AdminForm action={action} sinBoton>
      {(errors) => (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
          <div className="space-y-6">
            <Seccion numero={1} icono="info" titulo="Información básica" descripcion="Datos de identificación y textos que verán los visitantes.">
              <div className="grid gap-5 md:grid-cols-2">
                <Field label="Nombre del atractivo" name="name" defaultValue={a?.name} errors={errors} required className="md:col-span-2" />
                <Field label="Slug (URL)" name="slug" defaultValue={a?.slug} errors={errors} required hint={SLUG_HINT} />
                <Field label="Categoría" name="category_id" defaultValue={a?.category_id} errors={errors} required
                  options={Object.fromEntries(categories.map((c) => [String(c.id), c.name]))} />
                <Field label="Provincia" name="province" defaultValue={a?.province} errors={errors} options={PROVINCIA_OPCIONES} />
                <Field label="Distrito" name="district" defaultValue={a?.district} errors={errors} hint="Ej.: Quinua" />
                <CampoResumen defaultValue={a?.summary} error={errors?.summary?.[0]} />
                <Field label="Descripción detallada" name="description" defaultValue={a?.description} errors={errors} textarea rows={6} className="md:col-span-2"
                  hint="Valor histórico, cultural o natural, y recomendaciones para el visitante." />
                <Field label="Información histórica / cultural" name="history" defaultValue={a?.history} errors={errors} textarea className="md:col-span-2" />
              </div>
            </Seccion>

            <Seccion numero={2} icono="lugar" tono="andes" titulo="Ubicación y acceso" descripcion="Datos para orientar al viajero desde la ciudad de Huamanga.">
              <div className="grid gap-5 md:grid-cols-2">
                <Field label="Dirección o referencia" name="address" defaultValue={a?.address} errors={errors} className="md:col-span-2" hint="Ej.: Carretera Ayacucho – Quinua, km 37" />
                <Field label="Latitud" name="latitude" type="number" step="any" defaultValue={a?.latitude} errors={errors} required hint="Ej.: -13.1631" />
                <Field label="Longitud" name="longitude" type="number" step="any" defaultValue={a?.longitude} errors={errors} required hint="Ej.: -74.2236" />
                <div className="grid gap-5 sm:grid-cols-3 md:col-span-2">
                  <Field label="Altitud (m s. n. m.)" name="altitude_m" type="number" step="1" defaultValue={a?.altitude_m} errors={errors} hint="Ej.: 3290" />
                  <Field label="Distancia por carretera (km)" name="road_km" type="number" step="0.1" defaultValue={a?.road_km} errors={errors} hint="Desde la Plaza Mayor" />
                  <Field label="Tiempo de viaje (min)" name="road_minutes" type="number" step="1" defaultValue={a?.road_minutes} errors={errors} hint="En vehículo" />
                </div>
                <Field label="Cómo llegar" name="how_to_get_there" defaultValue={a?.how_to_get_there} errors={errors} textarea rows={3} className="md:col-span-2" />
              </div>
            </Seccion>

            <Seccion numero={3} icono="calendario" titulo="Información para la visita" descripcion="Horarios, costos y recomendaciones prácticas.">
              <div className="grid gap-5 md:grid-cols-2">
                <Field label="Horario de atención" name="schedule" defaultValue={a?.schedule} errors={errors} textarea rows={2} hint="Ej.: Mar. a dom., 8:30 a. m. – 5:00 p. m." />
                <Field label="Costo de ingreso" name="prices" defaultValue={a?.prices} errors={errors} textarea rows={2} hint="Ej.: General S/ 10 · Estudiantes S/ 5" />
                <Field label="Mejor época" name="best_season" defaultValue={a?.best_season} errors={errors} hint="Ej.: Abril a octubre (temporada seca)" />
                <Field label="Duración de la visita" name="visit_duration" defaultValue={a?.visit_duration} errors={errors} hint="Ej.: Medio día" />
                <Field label="Dificultad" name="difficulty" defaultValue={a?.difficulty} errors={errors} options={opts(DIFFICULTIES)} />
                <Field label="Estado de conservación" name="conservation" defaultValue={a?.conservation} errors={errors} options={opts(CONSERVATION)} />
                <Field label="Servicios" name="services" defaultValue={a?.services} errors={errors} textarea rows={2} />
                <Field label="Accesibilidad" name="accessibility" defaultValue={a?.accessibility} errors={errors} textarea rows={2} />
                <Field label="Contacto" name="contact" defaultValue={a?.contact} errors={errors} hint="Solo datos institucionales, no personales." />
                <Field label="Video (URL de YouTube, https)" name="video_url" defaultValue={a?.video_url} errors={errors} />
              </div>
            </Seccion>

            <Seccion numero={4} icono="foto" titulo="Fotografía" descripcion="Imagen principal de la ficha y de las tarjetas del catálogo.">
              <div className="space-y-5">
                <CampoFoto actual={a?.cover_image_url} />
                <Field label="Crédito fotográfico" name="cover_credit" defaultValue={a?.cover_credit} errors={errors}
                  hint="Autor, fuente y licencia. Ej.: Foto: Nombre del autor, Wikimedia Commons, CC BY-SA 4.0" />
              </div>
            </Seccion>
          </div>

          <aside className="space-y-4 lg:sticky lg:top-6">
            <Seccion numero={5} icono="ajustes" titulo="Publicación">
              <fieldset className="space-y-2.5">
                <legend className="mb-3 text-sm font-semibold text-ink">Visibilidad en el portal</legend>
                {Object.entries(statusOptions).map(([valor, texto]) => (
                  <label key={valor} className="flex cursor-pointer gap-3 rounded-xl border border-line p-3 transition hover:bg-stone-50 has-checked:border-brand-500 has-checked:bg-brand-50/60">
                    <input type="radio" name="status" value={valor} defaultChecked={valor === estadoActual} required className="mt-0.5 h-4 w-4 accent-brand-600" />
                    <span>
                      <span className="block text-sm font-semibold text-ink">{texto}</span>
                      <span className="block text-xs leading-relaxed text-muted">{DESCRIPCION_ESTADO[valor]}</span>
                    </span>
                  </label>
                ))}
                {errors?.status?.[0] && <p className="text-xs text-red-700">{errors.status[0]}</p>}
                {!canPublish && <p className="text-xs text-muted">Su rol puede enviar a revisión; publicar lo hace un técnico o director.</p>}
              </fieldset>

              <label className="mt-5 flex cursor-pointer gap-3 border-t border-line pt-5">
                <input type="checkbox" name="featured" defaultChecked={a?.featured} className="mt-0.5 h-4 w-4 accent-brand-600" />
                <span>
                  <span className="block text-sm font-semibold text-ink">Destacar en el catálogo</span>
                  <span className="block text-xs leading-relaxed text-muted">Se muestra como recomendado al inicio de la página de atractivos. Solo uno a la vez: marcar este quita el anterior.</span>
                </span>
              </label>
            </Seccion>

            <div className="flex flex-col gap-2 rounded-2xl border border-line bg-white p-4 shadow-sm">
              <BotonGuardar className="btn-primary w-full justify-center py-3">
                <Icono nombre="subir" className="h-4 w-4" /> {a ? 'Guardar cambios' : 'Registrar atractivo'}
              </BotonGuardar>
              <Link href="/admin/atractivos" className="btn-secondary w-full justify-center">Cancelar</Link>
            </div>
          </aside>
        </div>
      )}
    </AdminForm>
  )
}
