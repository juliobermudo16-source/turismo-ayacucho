'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { requirePermission } from '@/lib/auth'
import { uploadCover } from '@/lib/storage'
import { createClient } from '@/lib/supabase/server'
import { dbErrorMessage, eventSchema, formDataToObject, type FormState } from '@/lib/validation'

// Los formularios usan datetime-local en hora de Lima (UTC−5, sin horario de verano).
const toLimaIso = (local: string) => `${local}:00-05:00`

function revalidatePublic(slug?: string) {
  revalidatePath('/')
  revalidatePath('/eventos')
  revalidatePath('/mapa')
  revalidatePath('/sitemap.xml')
  if (slug) revalidatePath(`/eventos/${slug}`)
}

export async function saveEvent(id: string | null, _prev: FormState, formData: FormData): Promise<FormState> {
  await requirePermission(id ? 'events.update' : 'events.create')
  const parsed = eventSchema.safeParse(formDataToObject(formData))
  if (!parsed.success) return { message: 'Revise los campos marcados.', errors: z.flattenError(parsed.error).fieldErrors }

  const supabase = await createClient()
  const cover = await uploadCover(supabase, 'events', formData.get('cover'))
  if (cover.error) return { message: cover.error }

  const payload = {
    ...parsed.data,
    starts_at: toLimaIso(parsed.data.starts_at),
    ends_at: parsed.data.ends_at ? toLimaIso(parsed.data.ends_at) : null,
    ...(cover.url && { cover_image_url: cover.url }),
  }
  const { error } = id
    ? await supabase.from('events').update(payload).eq('id', id)
    : await supabase.from('events').insert(payload)
  if (error) return { message: dbErrorMessage(error) }

  revalidatePublic(parsed.data.slug)
  redirect('/admin/eventos?ok=guardado')
}

export async function deleteEvent(id: string) {
  await requirePermission('events.delete')
  const supabase = await createClient()
  const { data } = await supabase.from('events').update({ deleted_at: new Date().toISOString() }).eq('id', id).select('slug').single()
  revalidatePublic(data?.slug)
  redirect('/admin/eventos?ok=eliminado')
}
