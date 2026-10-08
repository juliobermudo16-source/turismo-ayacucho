import type { MetadataRoute } from 'next'
import { createPublicClient } from '@/lib/supabase/server'

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'
  const supabase = createPublicClient()
  const [a, p, e] = await Promise.all([
    supabase.from('attractions').select('slug, updated_at').eq('status', 'PUBLICADO').is('deleted_at', null),
    supabase.from('providers').select('slug, updated_at').eq('status', 'ACTIVO').is('deleted_at', null),
    supabase.from('events').select('slug, updated_at').in('status', ['PUBLICADO', 'FINALIZADO']).is('deleted_at', null),
  ])
  const statics = ['', '/atractivos', '/prestadores', '/eventos', '/mapa', '/planificador'].map((path) => ({
    url: base + path,
    changeFrequency: 'weekly' as const,
    priority: path === '' ? 1 : 0.8,
  }))
  return [
    ...statics,
    ...(a.data ?? []).map((r) => ({ url: `${base}/atractivos/${r.slug}`, lastModified: r.updated_at, priority: 0.7 })),
    ...(p.data ?? []).map((r) => ({ url: `${base}/prestadores/${r.slug}`, lastModified: r.updated_at, priority: 0.6 })),
    ...(e.data ?? []).map((r) => ({ url: `${base}/eventos/${r.slug}`, lastModified: r.updated_at, priority: 0.6 })),
  ]
}
