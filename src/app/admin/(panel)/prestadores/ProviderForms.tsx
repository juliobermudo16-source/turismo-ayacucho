'use client'

import { useActionState } from 'react'
import { AdminForm, Field, FileField, SLUG_HINT } from '@/components/admin/Form'
import { PROVIDER_TRANSITIONS, PROVIDER_TYPES, STATUS_LABELS, type ProviderStatus } from '@/lib/domain'
import type { Tables } from '@/lib/database.types'
import type { FormState } from '@/lib/validation'

type Action = (prev: FormState, fd: FormData) => Promise<FormState>

export function ProviderForm({ action, provider }: { action: Action; provider?: Tables<'providers'> }) {
  const p = provider
  return (
    <AdminForm action={action}>
      {(errors) => (
        <>
          <fieldset className="grid gap-4 rounded-xl border border-line bg-white p-5 md:grid-cols-2">
            <legend className="px-1 font-semibold">Datos generales</legend>
            <Field label="Tipo" name="type" defaultValue={p?.type} errors={errors} required options={PROVIDER_TYPES} />
            <Field label="Nombre comercial" name="trade_name" defaultValue={p?.trade_name} errors={errors} required />
            <Field label="Slug (URL)" name="slug" defaultValue={p?.slug} errors={errors} required hint={SLUG_HINT} />
            <Field label="RUC" name="ruc" defaultValue={p?.ruc} errors={errors} hint="11 dígitos; se valida el dígito verificador" />
            <Field label="Representante" name="representative" defaultValue={p?.representative} errors={errors} />
            <Field label="Rango de precio" name="price_range" defaultValue={p?.price_range} errors={errors}
              options={{ '1': 'S/ (económico)', '2': 'S/ S/', '3': 'S/ S/ S/', '4': 'S/ S/ S/ S/ (alto)' }} />
            <Field label="Descripción" name="description" defaultValue={p?.description} errors={errors} textarea className="md:col-span-2" />
            <Field label="Servicios" name="services" defaultValue={p?.services} errors={errors} textarea rows={2} className="md:col-span-2" />
          </fieldset>
          <fieldset className="grid gap-4 rounded-xl border border-line bg-white p-5 md:grid-cols-2">
            <legend className="px-1 font-semibold">Ubicación y contacto</legend>
            <Field label="Dirección" name="address" defaultValue={p?.address} errors={errors} />
            <Field label="Distrito" name="district" defaultValue={p?.district} errors={errors} />
            <Field label="Latitud" name="latitude" type="number" step="any" defaultValue={p?.latitude} errors={errors} />
            <Field label="Longitud" name="longitude" type="number" step="any" defaultValue={p?.longitude} errors={errors} />
            <Field label="Teléfono" name="phone" defaultValue={p?.phone} errors={errors} />
            <Field label="Correo" name="email" type="email" defaultValue={p?.email} errors={errors} />
            <Field label="Sitio web (https)" name="website" defaultValue={p?.website} errors={errors} />
            <Field label="Facebook (https)" name="facebook" defaultValue={p?.facebook} errors={errors} />
            <Field label="Instagram (https)" name="instagram" defaultValue={p?.instagram} errors={errors} />
            <FileField label="Fotografía" name="cover" current={p?.cover_image_url} />
          </fieldset>
        </>
      )}
    </AdminForm>
  )
}

export function TransitionForm({ action, status }: { action: Action; status: string }) {
  const [state, formAction, pending] = useActionState(action, {})
  const targets = PROVIDER_TRANSITIONS[status as ProviderStatus] ?? []
  if (targets.length === 0) return null
  return (
    <form action={formAction} className="space-y-3 rounded-xl border border-line bg-white p-5">
      <h2 className="font-semibold">Cambiar estado</h2>
      {state.message && <p role="alert" className={`rounded-md p-2 text-sm ${state.ok ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>{state.message}</p>}
      <label className="label" htmlFor="to">Nuevo estado</label>
      <select id="to" name="to" className="field" required>
        {targets.map((t) => <option key={t} value={t}>{STATUS_LABELS[t]}</option>)}
      </select>
      <label className="label" htmlFor="notes">Motivo / observaciones</label>
      <textarea id="notes" name="notes" rows={3} className="field" placeholder="Obligatorio para Observado y Suspendido" />
      {state.errors?.notes && <p className="text-xs text-red-700">{state.errors.notes[0]}</p>}
      <button className="btn-primary" disabled={pending}>{pending ? 'Aplicando…' : 'Aplicar transición'}</button>
    </form>
  )
}
