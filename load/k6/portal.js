// Prueba de carga del portal público con k6.
// Simula turistas que navegan: portada, atractivos, hospedajes, mapa y la API de "¿Qué hay cerca?".
//
// Uso:
//   k6 run load/k6/portal.js
//   k6 run -e BASE_URL=https://juliosis.lat load/k6/portal.js
//
// Carga moderada a propósito: el objetivo es medir tiempos de respuesta y la caché,
// no tumbar el sitio ni activar las reglas del firewall de Cloudflare.
import http from 'k6/http'
import { check, group, sleep } from 'k6'
import { Rate, Trend } from 'k6/metrics'
import { textSummary } from 'https://jslib.k6.io/k6-summary/0.1.0/index.js'

const BASE = __ENV.BASE_URL || 'https://juliosis.lat'

const cacheHits = new Rate('cache_hit_cdn')
const apiCercanos = new Trend('api_cercanos_ms', true)

export const options = {
  scenarios: {
    turistas: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '30s', target: 10 }, // calentamiento
        { duration: '1m', target: 25 }, // carga sostenida
        { duration: '30s', target: 50 }, // pico
        { duration: '20s', target: 0 }, // bajada
      ],
      gracefulRampDown: '10s',
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'], // menos de 1 % de errores
    http_req_duration: ['p(95)<1500'], // 95 % de respuestas en menos de 1,5 s
    'http_req_duration{pagina:portada}': ['p(95)<1500'],
    api_cercanos_ms: ['p(95)<2000'],
    checks: ['rate>0.99'],
  },
  userAgent: 'k6-prueba-carga-proyecto-academico',
}

function pedir(url, pagina) {
  const res = http.get(`${BASE}${url}`, { tags: { pagina } })
  const estado = res.headers['Cf-Cache-Status'] || res.headers['cf-cache-status'] || ''
  cacheHits.add(estado === 'HIT')
  check(res, {
    [`${pagina}: responde 200`]: (r) => r.status === 200,
  })
  return res
}

export default function () {
  group('portada', () => {
    pedir('/', 'portada')
  })
  sleep(1)

  group('atractivos', () => {
    pedir('/atractivos', 'atractivos')
  })
  sleep(1)

  group('hospedajes', () => {
    pedir('/prestadores?tipo=alojamiento', 'hospedajes')
  })
  sleep(1)

  group('mapa y cercanos', () => {
    pedir('/mapa', 'mapa')
    const res = http.get(`${BASE}/api/v1/cercanos?lat=-13.1631&lng=-74.2236&radio=3000`, { tags: { pagina: 'api_cercanos' } })
    apiCercanos.add(res.timings.duration)
    check(res, {
      'api_cercanos: responde 200': (r) => r.status === 200,
      'api_cercanos: devuelve JSON con datos': (r) => {
        try {
          return Array.isArray(r.json('data'))
        } catch {
          return false
        }
      },
    })
  })
  sleep(2)
}

export function handleSummary(data) {
  return {
    'load/k6/resultados/resumen.json': JSON.stringify(data, null, 2),
    stdout: textSummary(data, { indent: ' ', enableColors: false }),
  }
}
