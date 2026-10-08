'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { requirePermission } from '@/lib/auth'
import { canTransitionProvider, transitionRequiresNotes } from '@/lib/domain'
import { uploadCover } from '@/lib/storage'
import { createClient } from '@/lib/supabase/server'
import { dbErrorMessage, formDataToObject, providerSchema, type FormState } from '@/lib/validation'

function revalidatePublic(slug?: string) {
  revalidatePath('/')
  revalidatePath('/prestadores')
  revalidatePath('/mapa')
  revalidatePath('/planificador')
  revalidatePath('/sitemap.xml')
  if (slug) revalidatePath(`/prestadores/${slug}`)
}

export async function saveProvider(id: string | null, _prev: FormState, formData: FormData): Promise<FormState> {
  await requirePermission(id ? 'providers.update' : 'providers.create')
  const parsed = providerSchema.safeParse(formDataToObject(formData))
  if (!parsed.success) return { message: 'Revise los campos marcados.', errors: z.flattenError(parsed.error).fieldErrors }

  const supabase = await createClient()
  const cover = await uploadCover(supabase, 'providers', formData.get('cover'))
  if (cover.error) return { message: cover.error }
  const payload = { ...parsed.data, ...(cover.url && { cover_image_url: cover.url }) }

  const { data, error } = id
    ? await supabase.from('providers').update(payload).eq('id', id).select('id').single()
    : await supabase.from('providers').insert(payload).select('id').single()
  if (error) return { message: dbErrorMessage(error) }

  revalidatePublic(parsed.data.slug)
  redirect(`/admin/prestadores/${data.id}?ok=guardado`)
}

const transitionSchema = z.object({ to: z.string(), notes: z.string().trim().max(1000).optional() })

export async function transitionProvider(id: string, _prev: FormState, formData: FormData): Promise<FormState> {
  await requirePermission('providers.approve')
  const { to, notes } = transitionSchema.parse({ to: formData.get('to'), notes: formData.get('notes') ?? '' })

  const supabase = await createClient()
  const { data: current } = await supabase.from('providers').select('status, slug').eq('id', id).single()
  if (!current) return { message: 'Prestador no encontrado.' }
  // Validación temprana; la BD vuelve a validar (trigger enforce_provider_rules)
  if (!canTransitionProvider(current.status, to)) return { message: `Transición no permitida: ${current.status} → ${to}` }
  if (transitionRequiresNotes(to) && !notes) return { message: 'Indique el motivo.', errors: { notes: ['El motivo es obligatorio para ' + to] } }

  const { error } = await supabase.from('providers').update({ status: to, status_notes: notes || null }).eq('id', id)
  if (error) return { message: dbErrorMessage(error) }

  revalidatePublic(current.slug)
  revalidatePath(`/admin/prestadores/${id}`)
  return { ok: true, message: `Estado actualizado a ${to}.` }
}

export async function deleteProvider(id: string) {
  await requirePermission('providers.delete')
  const supabase = await createClient()
  const { data } = await supabase.from('providers').update({ deleted_at: new Date().toISOString() }).eq('id', id).select('slug').single()
  revalidatePublic(data?.slug)
  redirect('/admin/prestadores?ok=eliminado')
}
