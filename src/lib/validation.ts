import { z } from 'zod'
import {
  ATTRACTION_STATUSES, CONSERVATION, DIFFICULTIES, EVENT_CATEGORIES, EVENT_STATUSES, PROVIDER_TYPES, isValidRuc,
} from '@/lib/domain'

const optionalText = (max = 5000) =>
  z.string().trim().max(max).transform((v) => (v === '' ? null : v)).nullable().optional()

const optionalEnum = <T extends readonly [string, ...string[]]>(values: T) =>
  z.union([z.enum(values), z.literal('')]).transform((v) => (v === '' ? null : v)).optional()

const slug = z.string().trim().min(3).max(200).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Solo minúsculas, números y guiones')

const lat = z.coerce.number().min(-90).max(90)
const lng = z.coerce.number().min(-180).max(180)
const optionalCoord = (schema: typeof lat) =>
  z.union([z.literal(''), schema]).transform((v) => (v === '' ? null : v)).nullable().optional()

const optionalUrl = z
  .union([z.literal(''), z.url({ protocol: /^https$/, message: 'Debe ser una URL https' })])
  .transform((v) => (v === '' ? null : v))
  .optional()

export const attractionSchema = z.object({
  name: z.string().trim().min(3, 'Mínimo 3 caracteres').max(200),
  slug,
  category_id: z.coerce.number().int().positive('Seleccione una categoría'),
  summary: optionalText(300),
  description: optionalText(),
  history: optionalText(),
  how_to_get_there: optionalText(),
  address: optionalText(300),
  district: optionalText(100),
  latitude: lat,
  longitude: lng,
  schedule: optionalText(1000),
  prices: optionalText(1000),
  services: optionalText(1000),
  accessibility: optionalText(1000),
  difficulty: optionalEnum(DIFFICULTIES),
  contact: optionalText(300),
  conservation: optionalEnum(CONSERVATION),
  status: z.enum(ATTRACTION_STATUSES),
  video_url: optionalUrl,
})
export type AttractionInput = z.infer<typeof attractionSchema>

const providerTypes = Object.keys(PROVIDER_TYPES) as [keyof typeof PROVIDER_TYPES, ...(keyof typeof PROVIDER_TYPES)[]]

export const providerSchema = z
  .object({
    type: z.enum(providerTypes),
    trade_name: z.string().trim().min(2).max(200),
    slug,
    ruc: z
      .string()
      .trim()
      .refine((v) => v === '' || isValidRuc(v), 'RUC inválido (11 dígitos y dígito verificador)')
      .transform((v) => (v === '' ? null : v))
      .optional(),
    representative: optionalText(200),
    description: optionalText(),
    address: optionalText(300),
    district: optionalText(100),
    latitude: optionalCoord(lat),
    longitude: optionalCoord(lng),
    phone: optionalText(30),
    email: z.union([z.literal(''), z.email('Correo inválido')]).transform((v) => (v === '' ? null : v)).optional(),
    website: optionalUrl,
    facebook: optionalUrl,
    instagram: optionalUrl,
    services: optionalText(1000),
    price_range: z.union([z.literal(''), z.coerce.number().int().min(1).max(4)]).transform((v) => (v === '' ? null : v)).optional(),
  })
  .refine((v) => (v.latitude == null) === (v.longitude == null), {
    message: 'Ingrese latitud y longitud, o ninguna',
    path: ['latitude'],
  })
export type ProviderInput = z.infer<typeof providerSchema>

const eventCategories = Object.keys(EVENT_CATEGORIES) as [keyof typeof EVENT_CATEGORIES, ...(keyof typeof EVENT_CATEGORIES)[]]

export const eventSchema = z
  .object({
    title: z.string().trim().min(3).max(200),
    slug,
    category: z.enum(eventCategories),
    description: optionalText(),
    program: optionalText(),
    starts_at: z.string().min(1, 'Fecha de inicio requerida'),
    ends_at: z.string().transform((v) => (v === '' ? null : v)).nullable().optional(),
    venue: optionalText(300),
    organizer: optionalText(200),
    latitude: optionalCoord(lat),
    longitude: optionalCoord(lng),
    status: z.enum(EVENT_STATUSES),
  })
  .refine((v) => !v.ends_at || v.ends_at >= v.starts_at, { message: 'La fecha de fin debe ser posterior al inicio', path: ['ends_at'] })
  .refine((v) => (v.latitude == null) === (v.longitude == null), { message: 'Ingrese latitud y longitud, o ninguna', path: ['latitude'] })
export type EventInput = z.infer<typeof eventSchema>

export type FormState = { ok?: boolean; message?: string; errors?: Record<string, string[] | undefined> }

export function formDataToObject(formData: FormData): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [k, v] of formData.entries()) if (typeof v === 'string' && !k.startsWith('$')) out[k] = v
  return out
}

/** Traduce errores de Postgres/RLS a mensajes comprensibles. */
export function dbErrorMessage(error: { code?: string; message: string }): string {
  if (error.code === '23505') return 'Ya existe un registro con ese slug.'
  if (error.code === '42501') return error.message.includes('row-level security') ? 'No tiene permiso para esta operación.' : error.message
  if (error.code === '23514') return error.message
  return 'No se pudo guardar: ' + error.message
}
