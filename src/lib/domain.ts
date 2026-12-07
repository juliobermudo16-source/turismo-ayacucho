// Catálogos y reglas de dominio compartidas entre UI, validación y pruebas.
// Las mismas reglas están en la BD (triggers); aquí se replican para dar feedback temprano.

export const ATTRACTION_STATUSES = ['BORRADOR', 'EN_REVISION', 'PUBLICADO', 'SUSPENDIDO', 'ARCHIVADO'] as const
export const PUBLISH_STATUSES: readonly string[] = ['PUBLICADO', 'SUSPENDIDO', 'ARCHIVADO']
export const DIFFICULTIES = ['BAJA', 'MEDIA', 'ALTA'] as const
export const CONSERVATION = ['BUENO', 'REGULAR', 'MALO', 'EN_RIESGO'] as const

export const PROVIDER_TYPES = {
  HOTEL: 'Hotel',
  HOSTAL: 'Hostal',
  ALOJAMIENTO: 'Alojamiento',
  RESTAURANTE: 'Restaurante',
  MERCADO: 'Mercado',
  AGENCIA: 'Agencia de viajes',
  GUIA: 'Guía de turismo',
  TRANSPORTE: 'Transporte',
  ARTESANO: 'Artesano',
  OPERADOR: 'Operador turístico',
  CENTRO_RECREATIVO: 'Centro recreativo',
  OTRO: 'Otro servicio',
} as const
export type ProviderType = keyof typeof PROVIDER_TYPES

export const PROVIDER_STATUSES = ['REGISTRADO', 'EN_EVALUACION', 'OBSERVADO', 'APROBADO', 'ACTIVO', 'SUSPENDIDO'] as const
export type ProviderStatus = (typeof PROVIDER_STATUSES)[number]

/** Máquina de estados de prestadores (spec RN-03). Debe coincidir con provider_transition_allowed() en BD. */
export const PROVIDER_TRANSITIONS: Record<ProviderStatus, ProviderStatus[]> = {
  REGISTRADO: ['EN_EVALUACION'],
  EN_EVALUACION: ['OBSERVADO', 'APROBADO'],
  OBSERVADO: ['EN_EVALUACION'],
  APROBADO: ['ACTIVO'],
  ACTIVO: ['SUSPENDIDO'],
  SUSPENDIDO: ['EN_EVALUACION'],
}

export function canTransitionProvider(from: string, to: string): boolean {
  return (PROVIDER_TRANSITIONS[from as ProviderStatus] ?? []).includes(to as ProviderStatus)
}

export function transitionRequiresNotes(to: string): boolean {
  return to === 'OBSERVADO' || to === 'SUSPENDIDO'
}

export const EVENT_CATEGORIES = {
  FESTIVIDAD: 'Festividad',
  FERIA: 'Feria',
  FESTIVAL: 'Festival',
  CULTURA: 'Cultura',
  DEPORTE: 'Deportes',
  GASTRONOMIA: 'Gastronomía',
  ARTESANIA: 'Artesanía',
  OTRO: 'Otro',
} as const
export const EVENT_STATUSES = ['BORRADOR', 'PUBLICADO', 'CANCELADO', 'FINALIZADO'] as const

export const STATUS_LABELS: Record<string, string> = {
  BORRADOR: 'Borrador',
  EN_REVISION: 'En revisión',
  PUBLICADO: 'Publicado',
  SUSPENDIDO: 'Suspendido',
  ARCHIVADO: 'Archivado',
  REGISTRADO: 'Registrado',
  EN_EVALUACION: 'En evaluación',
  OBSERVADO: 'Observado',
  APROBADO: 'Aprobado',
  ACTIVO: 'Activo',
  CANCELADO: 'Cancelado',
  FINALIZADO: 'Finalizado',
}

export const MONTHS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

/** Convierte un texto en slug URL-amigable: "Laguna de Paca" → "laguna-de-paca". */
export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 200)
}

/** RUC peruano: 11 dígitos, prefijo 10/15/17/20 y dígito verificador módulo 11. */
export function isValidRuc(ruc: string): boolean {
  if (!/^(10|15|17|20)\d{9}$/.test(ruc)) return false
  const weights = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2]
  const sum = weights.reduce((acc, w, i) => acc + w * Number(ruc[i]), 0)
  const check = (11 - (sum % 11)) % 10
  return check === Number(ruc[10])
}
