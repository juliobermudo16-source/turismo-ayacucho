'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { requirePermission } from '@/lib/auth'
import { uploadCover } from '@/lib/storage'
import { createClient } from '@/lib/supabase/server'
import { attractionSchema, dbErrorMessage, formDataToObject, type FormState } from '@/lib/validation'

function revalidatePublic(slug?: string) {
  revalidatePath('/')
  revalidatePath('/atractivos')
  revalidatePath('/mapa')
  revalidatePath('/planificador')
  revalidatePath('/sitemap.xml')
  if (slug) revalidatePath(`/atractivos/${slug}`)
}

export async function saveAttraction(id: string | null, _prev: FormState, formData: FormData): Promise<FormState> {
  await requirePermission(id ? 'attractions.update' : 'attractions.create')

  const parsed = attractionSchema.safeParse(formDataToObject(formData))
  if (!parsed.success) return { message: 'Revise los campos marcados.', errors: z.flattenError(parsed.error).fieldErrors }

  const supabase = await createClient()
  const cover = await uploadCover(supabase, 'attractions', formData.get('cover'))
  if (cover.error) return { message: cover.error }

  const payload = { ...parsed.data, ...(cover.url && { cover_image_url: cover.url }) }
  // RLS + triggers validan permisos (p. ej. publicar requiere attractions.publish)
  const { error } = id
    ? await supabase.from('attractions').update(payload).eq('id', id)
    : await supabase.from('attractions').insert(payload)
  if (error) return { message: dbErrorMessage(error) }

  revalidatePublic(parsed.data.slug)
  redirect('/admin/atractivos?ok=guardado')
}

export async function deleteAttraction(id: string) {
  await requirePermission('attractions.delete')
  const supabase = await createClient()
  const { data } = await supabase.from('attractions').update({ deleted_at: new Date().toISOString() }).eq('id', id).select('slug').single()
  revalidatePublic(data?.slug)
  redirect('/admin/atractivos?ok=eliminado')
}
