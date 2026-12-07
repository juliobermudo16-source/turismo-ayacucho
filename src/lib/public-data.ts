import 'server-only'
import { createPublicClient } from '@/lib/supabase/server'
import { formatearFechaEvento } from '@/lib/calendario'
import type { MapPoint } from '@/components/map/layers'
import { EVENT_CATEGORIES, PROVIDER_TYPES } from '@/lib/domain'

// Consultas del portal público: cliente anónimo (sin cookies) → cacheable con ISR.
// RLS garantiza que solo se devuelve contenido PUBLICADO / ACTIVO.

export async function listAttractions(opts: { q?: string; category?: string; sort?: string } = {}) {
  const supabase = createPublicClient()
  let query = supabase
    .from('attractions')
    .select('id, name, slug, summary, district, province, latitude, longitude, cover_image_url, cover_credit, difficulty, published_at, altitude_m, road_km, road_minutes, best_season, visit_duration, featured, categories!inner(name, slug)')
    .eq('status', 'PUBLICADO')
    .is('deleted_at', null)
  if (opts.q) query = query.ilike('name', `%${opts.q.replace(/[%_,()]/g, '')}%`)
  if (opts.category) query = query.eq('categories.slug', opts.category)
  query = opts.sort === 'recientes' ? query.order('published_at', { ascending: false }) : query.order('name')
  const { data, error } = await query.limit(100)
  if (error) throw error
  return data
}

/** Rutas turísticas publicadas (módulo planificador). */
export async function listRoutes() {
  const supabase = createPublicClient()
  const { data, error } = await supabase.from('routes').select('*').eq('status', 'PUBLICADO').order('sort')
  if (error) throw error
  return data
}

/** Eventos publicados que se cruzan con un rango de fechas (vista de calendario). */
export async function listEventsBetween(desde: Date, hasta: Date) {
  const supabase = createPublicClient()
  const { data, error } = await supabase
    .from('events')
    .select('id, title, slug, category, starts_at, ends_at, venue, province, status')
    .in('status', ['PUBLICADO', 'FINALIZADO'])
    .is('deleted_at', null)
    .lt('starts_at', hasta.toISOString())
    .or(`ends_at.gte.${desde.toISOString()},and(ends_at.is.null,starts_at.gte.${desde.toISOString()})`)
    .order('starts_at')
  if (error) throw error
  return data
}

export async function getAttraction(slug: string) {
  const supabase = createPublicClient()
  const { data } = await supabase
    .from('attractions')
    .select('*, categories(name, slug)')
    .eq('slug', slug)
    .eq('status', 'PUBLICADO')
    .is('deleted_at', null)
    .maybeSingle()
  return data
}

export async function listCategories() {
  const supabase = createPublicClient()
  const { data } = await supabase.from('categories').select('id, name, slug').eq('scope', 'ATTRACTION').order('name')
  return data ?? []
}

export async function listProviders(opts: { types?: string[]; q?: string; sort?: string } = {}) {
  const supabase = createPublicClient()
  let query = supabase
    .from('providers')
    .select('id, type, trade_name, slug, description, district, address, latitude, longitude, price_range, cover_image_url, website')
    .eq('status', 'ACTIVO')
    .is('deleted_at', null)
  if (opts.types?.length) query = query.in('type', opts.types)
  if (opts.q) query = query.ilike('trade_name', `%${opts.q.replace(/[%_,()]/g, '')}%`)
  query = opts.sort === 'precio' ? query.order('price_range', { ascending: true, nullsFirst: false }) : query.order('trade_name')
  // Desempate estable: las imágenes ilustrativas se reparten según este orden
  const { data, error } = await query.order('slug').limit(500)
  if (error) throw error
  return data
}

export async function getProvider(slug: string) {
  const supabase = createPublicClient()
  const { data } = await supabase
    .from('providers')
    .select('id, type, trade_name, slug, description, district, address, latitude, longitude, phone, email, website, facebook, instagram, services, price_range, cover_image_url')
    .eq('slug', slug)
    .eq('status', 'ACTIVO')
    .is('deleted_at', null)
    .maybeSingle()
  return data
}

export async function listEvents(opts: { upcomingOnly?: boolean; category?: string } = {}) {
  const supabase = createPublicClient()
  let query = supabase
    .from('events')
    .select('id, title, slug, category, description, starts_at, ends_at, venue, latitude, longitude, cover_image_url, status')
    .in('status', ['PUBLICADO', 'FINALIZADO'])
    .is('deleted_at', null)
    .order('starts_at')
  if (opts.upcomingOnly) query = query.gte('starts_at', new Date(Date.now() - 86400000).toISOString())
  if (opts.category) query = query.eq('category', opts.category)
  const { data, error } = await query.limit(100)
  if (error) throw error
  return data
}

export async function getEvent(slug: string) {
  const supabase = createPublicClient()
  const { data } = await supabase
    .from('events')
    .select('*')
    .eq('slug', slug)
    .in('status', ['PUBLICADO', 'FINALIZADO'])
    .is('deleted_at', null)
    .maybeSingle()
  return data
}

export function providerLayer(type: string): string {
  if (['HOTEL', 'HOSTAL', 'ALOJAMIENTO'].includes(type)) return 'ALOJAMIENTO'
  if (type === 'RESTAURANTE') return 'RESTAURANTE'
  if (type === 'ARTESANO') return 'ARTESANIA'
  return 'SERVICIO'
}

/** Todos los puntos del mapa turístico (atractivos, prestadores activos, eventos con ubicación). */
export async function getMapPoints(): Promise<MapPoint[]> {
  const [attractions, providers, events] = await Promise.all([listAttractions(), listProviders(), listEvents({ upcomingOnly: true })])
  return [
    ...attractions.map((a) => ({
      id: a.id, lat: a.latitude, lng: a.longitude, title: a.name, subtitle: a.categories?.name, href: `/atractivos/${a.slug}`, layer: 'ATRACTIVO', image: a.cover_image_url,
    })),
    ...providers
      .filter((p) => p.latitude != null && p.longitude != null)
      .map((p) => ({
        id: p.id, lat: p.latitude!, lng: p.longitude!, title: p.trade_name,
        subtitle: PROVIDER_TYPES[p.type as keyof typeof PROVIDER_TYPES], href: `/prestadores/${p.slug}`, layer: providerLayer(p.type),
      })),
    ...events
      .filter((e) => e.latitude != null && e.longitude != null)
      .map((e) => ({
        id: e.id, lat: e.latitude!, lng: e.longitude!, title: e.title,
        subtitle: EVENT_CATEGORIES[e.category as keyof typeof EVENT_CATEGORIES], href: `/eventos/${e.slug}`, layer: 'EVENTO',
      })),
  ]
}

/** Cifras reales de visitantes del año más reciente, para la portada (sin datos personales). */
export async function resumenVisitantes() {
  const supabase = createPublicClient()
  const { data } = await supabase.from('estadisticas_visitantes').select('anio, mes, recurso, total')
  if (!data || data.length === 0) return null
  const anio = Math.max(...data.map((f) => f.anio))
  const delAnio = data.filter((f) => f.anio === anio)
  return {
    anio,
    total: delAnio.reduce((a, f) => a + (f.total ?? 0), 0),
    recursos: new Set(delAnio.map((f) => f.recurso)).size,
    meses: new Set(delAnio.map((f) => f.mes)).size,
  }
}

/** Fecha del evento; los de "todo el día" se muestran sin hora (ver lib/calendario). */
export function formatDateRange(starts: string, ends: string | null): string {
  return formatearFechaEvento(starts, ends)
}
