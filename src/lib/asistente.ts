import { distanceMeters, formatDistance } from './geo'
import { leerRegistro, resumenRegistro } from './registro'
import { ZONAS_COMIDA, zonaDe } from './restaurantes'

/**
 * Asistente turístico sin IA externa: entiende la pregunta por palabras clave y
 * responde SOLO con datos publicados en el portal (atractivos, hospedajes, eventos).
 * No inventa: si no hay datos, lo dice y ofrece el enlace a la sección.
 */

export type Intencion = 'saludo' | 'hospedaje' | 'comida' | 'eventos' | 'como_llegar' | 'itinerario' | 'buscar'

export type Tarjeta = { titulo: string; subtitulo?: string; href: string; mapa?: string }
export type Respuesta = { texto: string; tarjetas: Tarjeta[]; enlace?: { texto: string; href: string } }

export type AtractivoDato = { name: string; slug: string; district: string | null; summary: string | null; latitude: number; longitude: number }
export type PrestadorDato = { trade_name: string; slug: string; type: string; district: string | null; description: string | null }
export type EventoDato = { title: string; slug: string; starts_at: string; venue: string | null }
export type Datos = { atractivos: AtractivoDato[]; prestadores: PrestadorDato[]; eventos: EventoDato[] }

export const MAX_PREGUNTA = 200
const PLAZA_MAYOR = { lat: -13.1631, lng: -74.2236 }
const VACIAS = new Set(['complejo', 'arqueologico', 'santuario', 'historico', 'barrio', 'plaza', 'mayor', 'catedral', 'hotel', 'hostal', 'para', 'como', 'llego', 'donde', 'desde', 'hasta', 'cerca', 'quiero', 'ayacucho', 'huamanga'])

/** Minúsculas, sin tildes y sin signos. */
export function normalizar(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9ñ\s]/g, ' ').replace(/\s+/g, ' ').trim()
}

export function detectarIntencion(pregunta: string): Intencion {
  const t = normalizar(pregunta)
  if (/\b(como (llego|llegar|ir|voy)|ruta a|llegar a|ir a)\b/.test(t)) return 'como_llegar'
  if (/\b(hotel|hoteles|hostal|hostales|dormir|hospedaje|hospedarme|alojamiento|albergue)\b/.test(t)) return 'hospedaje'
  if (/\b(comer|restaurante|restaurantes|comida|almorzar|cenar|plato)\b/.test(t)) return 'comida'
  if (/\b(evento|eventos|fiesta|fiestas|festival|feria|semana santa|carnaval|agenda)\b/.test(t)) return 'eventos'
  if (/\b(un dia|1 dia|dos dias|2 dias|itinerario|que visitar|que ver|recomiendas|recomienda|tour|recorrido)\b/.test(t)) return 'itinerario'
  if (/^(hola|buenas|buenos dias|buenas tardes|buenas noches|hey)\b/.test(t)) return 'saludo'
  return 'buscar'
}

const enlaceComoLlegar = (a: AtractivoDato) => `https://www.google.com/maps/dir/?api=1&destination=${a.latitude},${a.longitude}`

function tarjetaAtractivo(a: AtractivoDato): Tarjeta {
  const km = formatDistance(distanceMeters(PLAZA_MAYOR, { lat: a.latitude, lng: a.longitude }))
  return { titulo: a.name, subtitulo: [a.district, `a ${km} de la Plaza Mayor`].filter(Boolean).join(' · '), href: `/atractivos/${a.slug}`, mapa: enlaceComoLlegar(a) }
}

const tarjetaPrestador = (p: PrestadorDato): Tarjeta => {
  const registro = leerRegistro(p.description)
  return {
    titulo: p.trade_name,
    subtitulo: [registro ? resumenRegistro(registro) : p.description?.split('.')[0], p.district].filter(Boolean).join(' · '),
    href: `/prestadores/${p.slug}`,
  }
}

/** Palabras significativas de la pregunta que aparecen en el nombre. */
function coincide(nombre: string, pregunta: string): boolean {
  const palabras = normalizar(pregunta).split(' ').filter((w) => w.length > 3 && !VACIAS.has(w))
  const n = normalizar(nombre)
  return palabras.some((w) => n.includes(w))
}

const fechaCorta = (iso: string) =>
  new Date(iso).toLocaleDateString('es-PE', { day: 'numeric', month: 'long', timeZone: 'America/Lima' })

export function componerRespuesta(pregunta: string, datos: Datos): Respuesta {
  const intencion = detectarIntencion(pregunta)

  switch (intencion) {
    case 'saludo':
      return {
        texto: '¡Hola! Soy el asistente turístico de Ayacucho. Puedo recomendarte qué visitar, dónde dormir, cómo llegar a un atractivo o qué eventos hay.',
        tarjetas: [],
      }

    case 'como_llegar': {
      const destino = datos.atractivos.find((a) => coincide(a.name, pregunta))
      if (!destino) {
        return { texto: 'No encontré ese lugar entre los atractivos publicados. Prueba con el nombre, por ejemplo "¿Cómo llego a Wari?".', tarjetas: [], enlace: { texto: 'Ver todos los atractivos', href: '/atractivos' } }
      }
      return { texto: `Así llegas a ${destino.name}. El botón "Cómo llegar" abre la ruta en Google Maps desde tu ubicación.`, tarjetas: [tarjetaAtractivo(destino)] }
    }

    case 'hospedaje': {
      const t = normalizar(pregunta)
      let lista = datos.prestadores.filter((p) => ['HOTEL', 'HOSTAL', 'ALOJAMIENTO'].includes(p.type))
      if (/\b(centro|huamanga|plaza)\b/.test(t)) lista = lista.filter((p) => normalizar(p.district ?? '') === 'ayacucho')
      const estrellas = (p: PrestadorDato) => Number(p.description?.match(/\((\d) Estrella/)?.[1] ?? 0)
      lista = [...lista].sort((a, b) => estrellas(b) - estrellas(a)).slice(0, 3)
      if (lista.length === 0) return { texto: 'Todavía no hay hospedajes publicados con ese criterio.', tarjetas: [], enlace: { texto: 'Ver hospedajes', href: '/prestadores?tipo=alojamiento' } }
      return { texto: 'Estos hospedajes están registrados en el directorio oficial del MINCETUR:', tarjetas: lista.map(tarjetaPrestador), enlace: { texto: 'Ver todos los hospedajes', href: '/prestadores?tipo=alojamiento' } }
    }

    case 'comida': {
      const t = normalizar(pregunta)
      const zona = /\b(centro|huamanga|plaza)\b/.test(t) ? ZONAS_COMIDA[0] : ZONAS_COMIDA.find((z) => z.clave !== 'huamanga' && t.includes(z.clave))
      let lista = datos.prestadores.filter((p) => p.type === 'RESTAURANTE' && (!zona || zonaDe(p.district) === zona.clave))
      // Mejor categoría primero: más tenedores y, a igual número, restaurante turístico
      const puntaje = (p: PrestadorDato) => {
        const r = leerRegistro(p.description)
        return r?.tipo === 'restaurante' ? r.tenedores * 2 + (r.turistico ? 1 : 0) : 0
      }
      lista = [...lista].sort((a, b) => puntaje(b) - puntaje(a)).slice(0, 3)
      if (lista.length === 0) {
        return zona
          ? { texto: `Todavía no hay restaurantes publicados en ${zona.etiqueta}.`, tarjetas: [], enlace: { texto: 'Ver todos los restaurantes', href: '/gastronomia#restaurantes' } }
          : { texto: 'Aún no hay restaurantes publicados en el portal.', tarjetas: [], enlace: { texto: 'Ir a Dónde comer', href: '/gastronomia' } }
      }
      return {
        texto: `Restaurantes${zona ? ` en ${zona.etiqueta}` : ''} registrados en el portal, de mayor a menor categoría:`,
        tarjetas: lista.map(tarjetaPrestador),
        enlace: { texto: 'Ver todos los restaurantes', href: zona ? `/gastronomia?zona=${zona.clave}#restaurantes` : '/gastronomia#restaurantes' },
      }
    }

    case 'eventos': {
      const lista = datos.eventos.slice(0, 3)
      if (lista.length === 0) return { texto: 'No hay eventos próximos publicados por ahora.', tarjetas: [], enlace: { texto: 'Ver la agenda', href: '/eventos' } }
      return {
        texto: 'Estos son los próximos eventos publicados:',
        tarjetas: lista.map((e) => ({ titulo: e.title, subtitulo: [fechaCorta(e.starts_at), e.venue].filter(Boolean).join(' · '), href: `/eventos/${e.slug}` })),
        enlace: { texto: 'Ver la agenda completa', href: '/eventos' },
      }
    }

    case 'itinerario': {
      const cercanos = [...datos.atractivos]
        .sort((a, b) => distanceMeters(PLAZA_MAYOR, { lat: a.latitude, lng: a.longitude }) - distanceMeters(PLAZA_MAYOR, { lat: b.latitude, lng: b.longitude }))
        .slice(0, 3)
      return {
        texto: 'Para un día te sugiero empezar por los atractivos más cercanos a la Plaza Mayor de Huamanga:',
        tarjetas: cercanos.map(tarjetaAtractivo),
        enlace: { texto: 'Armar mi itinerario', href: '/planificador' },
      }
    }

    default: {
      const atractivos = datos.atractivos.filter((a) => coincide(a.name, pregunta)).slice(0, 2).map(tarjetaAtractivo)
      const prestadores = datos.prestadores.filter((p) => coincide(p.trade_name, pregunta)).slice(0, 2).map(tarjetaPrestador)
      const tarjetas = [...atractivos, ...prestadores]
      if (tarjetas.length > 0) return { texto: 'Esto es lo que encontré en el portal:', tarjetas }
      return {
        texto: 'No encontré información sobre eso. Puedo ayudarte con atractivos, hospedajes, cómo llegar a un lugar o eventos. Prueba con una de las sugerencias.',
        tarjetas: [],
      }
    }
  }
}
