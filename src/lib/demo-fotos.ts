import 'server-only'
import { existsSync } from 'node:fs'
import path from 'node:path'

const EXTENSIONES = ['webp', 'jpg', 'jpeg', 'png'] as const

/**
 * Fotos de demostración local: solo para presentar el proyecto desde la laptop.
 * Las fotos van en public/demo-local/<slug>.<ext> (carpeta ignorada por Git) y solo
 * se usan si DEMO_FOTOS_LOCALES=1 en .env.local. En producción no existen ni se activan.
 */
export function fotoDemoLocal(slug: string): string | null {
  if (process.env.DEMO_FOTOS_LOCALES !== '1') return null
  for (const ext of EXTENSIONES) {
    if (existsSync(path.join(process.cwd(), 'public', 'demo-local', `${slug}.${ext}`))) return `/demo-local/${slug}.${ext}`
  }
  return null
}
