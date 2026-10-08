import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/database.types'

const ALLOWED = new Set(['image/jpeg', 'image/png', 'image/webp'])
const MAX_BYTES = 4 * 1024 * 1024

/**
 * Sube una imagen al bucket público "media" con el cliente del usuario (RLS exige media.manage).
 * Nombre aleatorio e inmutable → la URL nunca cambia de contenido y la CDN puede cachearla largo tiempo.
 */
export async function uploadCover(
  supabase: SupabaseClient<Database>,
  folder: 'attractions' | 'providers' | 'events',
  file: FormDataEntryValue | null,
): Promise<{ url?: string; error?: string }> {
  if (!(file instanceof File) || file.size === 0) return {}
  if (!ALLOWED.has(file.type)) return { error: 'Formato no permitido (use JPG, PNG o WebP).' }
  if (file.size > MAX_BYTES) return { error: 'La imagen supera 4 MB.' }

  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg'
  const path = `${folder}/${crypto.randomUUID()}.${ext}`
  const { error } = await supabase.storage.from('media').upload(path, file, {
    contentType: file.type,
    cacheControl: '31536000',
    upsert: false,
  })
  if (error) return { error: 'No se pudo subir la imagen: ' + error.message }
  return { url: supabase.storage.from('media').getPublicUrl(path).data.publicUrl }
}
