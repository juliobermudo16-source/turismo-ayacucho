'use client'

import { AdminForm, Field, FileField, SLUG_HINT } from '@/components/admin/Form'
import { EVENT_CATEGORIES, EVENT_STATUSES, STATUS_LABELS } from '@/lib/domain'
import type { Tables } from '@/lib/database.types'
import type { FormState } from '@/lib/validation'

/** timestamptz → "YYYY-MM-DDTHH:mm" en hora de Lima para <input type="datetime-local">. */
function toLocalInput(iso: string | null | undefined): string {
  if (!iso) return ''
  const d = new Date(new Date(iso).getTime() - 5 * 3600 * 1000)
  return d.toISOString().slice(0, 16)
}

export function EventForm({ action, event }: { action: (prev: FormState, fd: FormData) => Promise<FormState>; event?: Tables<'events'> }) {
  const e = event
  return (
    <AdminForm action={action}>
      {(errors) => (
        <fieldset className="grid gap-4 rounded-xl border border-line bg-white p-5 md:grid-cols-2">
          <legend className="px-1 font-semibold">Evento</legend>
          <Field label="Nombre" name="title" defaultValue={e?.title} errors={errors} required />
          <Field label="Slug (URL)" name="slug" defaultValue={e?.slug} errors={errors} required hint={SLUG_HINT} />
          <Field label="Categoría" name="category" defaultValue={e?.category} errors={errors} required options={EVENT_CATEGORIES} />
          <Field label="Estado" name="status" defaultValue={e?.status ?? 'BORRADOR'} errors={errors} required
            options={Object.fromEntries(EVENT_STATUSES.map((s) => [s, STATUS_LABELS[s]]))} />
          <Field label="Inicio (hora de Lima)" name="starts_at" type="datetime-local" defaultValue={toLocalInput(e?.starts_at)} errors={errors} required />
          <Field label="Fin (hora de Lima)" name="ends_at" type="datetime-local" defaultValue={toLocalInput(e?.ends_at)} errors={errors} />
          <Field label="Lugar" name="venue" defaultValue={e?.venue} errors={errors} />
          <Field label="Organizador" name="organizer" defaultValue={e?.organizer} errors={errors} />
          <Field label="Latitud" name="latitude" type="number" step="any" defaultValue={e?.latitude} errors={errors} />
          <Field label="Longitud" name="longitude" type="number" step="any" defaultValue={e?.longitude} errors={errors} />
          <Field label="Descripción" name="description" defaultValue={e?.description} errors={errors} textarea className="md:col-span-2" />
          <Field label="Programa" name="program" defaultValue={e?.program} errors={errors} textarea className="md:col-span-2" hint="Una actividad por línea, con fecha y hora." />
          <FileField label="Afiche / fotografía" name="cover" current={e?.cover_image_url} />
        </fieldset>
      )}
    </AdminForm>
  )
}
