'use client'

import { AdminForm, Field, FileField, SLUG_HINT } from '@/components/admin/Form'
import { ATTRACTION_STATUSES, CONSERVATION, DIFFICULTIES, STATUS_LABELS } from '@/lib/domain'
import type { Tables } from '@/lib/database.types'
import type { FormState } from '@/lib/validation'

const opts = (values: readonly string[]) => Object.fromEntries(values.map((v) => [v, STATUS_LABELS[v] ?? v.charAt(0) + v.slice(1).toLowerCase().replace('_', ' ')]))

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

  return (
    <AdminForm action={action}>
      {(errors) => (
        <>
          <fieldset className="grid gap-4 rounded-xl border border-line bg-white p-5 md:grid-cols-2">
            <legend className="px-1 font-semibold">Datos generales</legend>
            <Field label="Nombre" name="name" defaultValue={a?.name} errors={errors} required />
            <Field label="Slug (URL)" name="slug" defaultValue={a?.slug} errors={errors} required hint={SLUG_HINT} />
            <Field label="Categoría" name="category_id" defaultValue={a?.category_id} errors={errors} required
              options={Object.fromEntries(categories.map((c) => [String(c.id), c.name]))} />
            <Field label="Estado" name="status" defaultValue={a?.status ?? 'BORRADOR'} errors={errors} required options={statusOptions}
              hint={canPublish ? undefined : 'Su rol puede enviar a revisión; publicar lo hace un técnico o director.'} />
            <Field label="Resumen (máx. 300)" name="summary" defaultValue={a?.summary} errors={errors} textarea rows={2} className="md:col-span-2" />
            <Field label="Descripción" name="description" defaultValue={a?.description} errors={errors} textarea className="md:col-span-2" />
            <Field label="Información histórica / cultural" name="history" defaultValue={a?.history} errors={errors} textarea className="md:col-span-2" />
          </fieldset>

          <fieldset className="grid gap-4 rounded-xl border border-line bg-white p-5 md:grid-cols-2">
            <legend className="px-1 font-semibold">Ubicación</legend>
            <Field label="Latitud" name="latitude" type="number" step="any" defaultValue={a?.latitude} errors={errors} required hint="Ej.: -13.1631" />
            <Field label="Longitud" name="longitude" type="number" step="any" defaultValue={a?.longitude} errors={errors} required hint="Ej.: -74.2236" />
            <Field label="Dirección" name="address" defaultValue={a?.address} errors={errors} />
            <Field label="Distrito" name="district" defaultValue={a?.district} errors={errors} />
            <Field label="Cómo llegar" name="how_to_get_there" defaultValue={a?.how_to_get_there} errors={errors} textarea className="md:col-span-2" />
          </fieldset>

          <fieldset className="grid gap-4 rounded-xl border border-line bg-white p-5 md:grid-cols-2">
            <legend className="px-1 font-semibold">Visita</legend>
            <Field label="Horarios" name="schedule" defaultValue={a?.schedule} errors={errors} textarea rows={2} />
            <Field label="Precios" name="prices" defaultValue={a?.prices} errors={errors} textarea rows={2} />
            <Field label="Servicios" name="services" defaultValue={a?.services} errors={errors} textarea rows={2} />
            <Field label="Accesibilidad" name="accessibility" defaultValue={a?.accessibility} errors={errors} textarea rows={2} />
            <Field label="Dificultad" name="difficulty" defaultValue={a?.difficulty} errors={errors} options={opts(DIFFICULTIES)} />
            <Field label="Estado de conservación" name="conservation" defaultValue={a?.conservation} errors={errors} options={opts(CONSERVATION)} />
            <Field label="Contacto" name="contact" defaultValue={a?.contact} errors={errors} />
            <Field label="Video (URL de YouTube, https)" name="video_url" defaultValue={a?.video_url} errors={errors} />
            <FileField label="Fotografía principal" name="cover" current={a?.cover_image_url} />
          </fieldset>
        </>
      )}
    </AdminForm>
  )
}
