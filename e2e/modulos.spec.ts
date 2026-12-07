import { expect, test, type Page } from '@playwright/test'

// Módulos del portal según las pantallas de Stitch: destinos, ficha, calendario, rutas,
// gastronomía, directorio y reserva de demostración. Solo leen: no guardan datos.

/** Ruta original de cada imagen (next/image la sirve como /_next/image?url=...). */
async function rutasDeImagen(page: Page, selector: string): Promise<[string, string][]> {
  return page.locator(selector).evaluateAll((imgs) =>
    imgs.map((img) => {
      const src = img.getAttribute('src') ?? ''
      const original = new URL(src, location.href).searchParams.get('url') ?? src
      return [img.getAttribute('alt') ?? '', original] as [string, string]
    }),
  )
}

test.describe('Explora destinos', () => {
  test('cada destino tiene su propia imagen (no se repiten)', async ({ page }) => {
    await page.goto('/atractivos')
    const pares = await rutasDeImagen(page, 'main article img[alt^="Fotografía de"]')
    const lugaresPorImagen = new Map<string, Set<string>>()
    for (const [lugar, ruta] of pares) {
      if (!lugaresPorImagen.has(ruta)) lugaresPorImagen.set(ruta, new Set())
      lugaresPorImagen.get(ruta)!.add(lugar)
    }
    for (const [ruta, lugares] of lugaresPorImagen) {
      expect(lugares.size, `${ruta} se repite en: ${[...lugares].join(', ')}`).toBe(1)
    }
    expect(lugaresPorImagen.size).toBeGreaterThanOrEqual(15)
  })

  test('filtra por tipo, busca por nombre y muestra la tabla de tiempos', async ({ page }) => {
    await page.goto('/atractivos')
    const filtros = page.getByRole('group', { name: 'Filtrar por tipo' })
    await filtros.getByRole('link', { name: /^Naturaleza/ }).click()
    await expect(page).toHaveURL(/grupo=naturaleza/)
    await expect(filtros.getByRole('link', { name: /^Naturaleza/ })).toHaveAttribute('aria-current', 'true')

    await page.goto('/atractivos')
    await page.getByLabel('Buscar por nombre o provincia').fill('Quinua')
    await page.getByRole('button', { name: 'Buscar' }).click()
    await expect(page).toHaveURL(/q=Quinua/)
    await expect(page.locator('main article h3', { hasText: 'Pueblo artesanal de Quinua' })).toBeVisible()

    await expect(page.getByRole('heading', { level: 2, name: 'Tiempos, rutas y altitud desde Huamanga' })).toBeVisible()
  })

  test('la ficha muestra datos de viaje, recomendaciones y emergencias, y se guarda en el itinerario', async ({ page }) => {
    await page.goto('/atractivos/complejo-arqueologico-de-vilcashuaman')
    await expect(page.getByRole('heading', { level: 1, name: 'Complejo Arqueológico de Vilcashuamán' })).toBeVisible()
    await expect(page.getByText('Altitud aproximada')).toBeVisible()
    await expect(page.getByText(/3\s477 m s\. n\. m\./).first()).toBeVisible()
    await expect(page.getByRole('heading', { level: 2, name: 'Sobre este lugar' })).toBeVisible()
    await expect(page.getByRole('heading', { level: 2, name: 'Emergencias' })).toBeVisible()
    await expect(page.getByRole('heading', { level: 2, name: /^Cerca de / })).toBeVisible()

    await page.getByRole('link', { name: 'Guardar en mi itinerario' }).click()
    await expect(page).toHaveURL(/\/planificador\?agregar=complejo-arqueologico-de-vilcashuaman/)
    await expect(page.getByRole('tab', { name: 'Día 1 (1)' })).toBeVisible()
  })
})

test.describe('Calendario de festividades', () => {
  test('navega por meses y muestra las festividades del mes', async ({ page }) => {
    await page.goto('/eventos?mes=2027-03')
    await expect(page.getByRole('heading', { level: 2, name: /marzo 2027/i })).toBeVisible()
    await expect(page.locator('main a[href="/eventos/semana-santa-ayacucho-2027"]').first()).toBeVisible()

    await page.getByRole('link', { name: 'Mes siguiente' }).click()
    await expect(page).toHaveURL(/mes=2027-04/)
    await expect(page.getByRole('heading', { level: 2, name: /abril 2027/i })).toBeVisible()
  })

  test('filtra por tipo de festividad', async ({ page }) => {
    await page.goto('/eventos')
    await page.getByRole('group', { name: 'Filtrar por tipo' }).getByRole('link', { name: 'Agropecuario y ferias' }).click()
    await expect(page).toHaveURL(/tipo=agropecuario/)
    await expect(page.locator('main a[href="/eventos/feria-agropecuaria-canaan-2027"]').first()).toBeVisible()
    await expect(page.locator('main a[href="/eventos/semana-santa-ayacucho-2027"]')).toHaveCount(0)
  })

  test('el próximo evento se agrega a Google Calendar o se descarga como .ics', async ({ page, request }) => {
    await page.goto('/eventos')
    await expect(page.getByRole('link', { name: 'Agregar a Google Calendar' })).toHaveAttribute('href', /calendar\.google\.com/)
    const ics = await page.getByRole('link', { name: 'Descargar .ics' }).getAttribute('href')
    expect(ics).toMatch(/^\/eventos\/[a-z0-9-]+\/ics$/)
    const res = await request.get(ics!)
    expect(res.status()).toBe(200)
    expect(res.headers()['content-type']).toContain('text/calendar')
    expect(await res.text()).toContain('BEGIN:VEVENT')
  })
})

test.describe('Planificador de rutas', () => {
  test('lista circuitos, filtra por duración y despliega el itinerario', async ({ page }) => {
    await page.goto('/planificador')
    const rutas = page.getByRole('heading', { level: 2, name: /^Ruta \d+:/ })
    const total = await rutas.count()
    expect(total).toBeGreaterThanOrEqual(6)

    await page.getByRole('group', { name: 'Filtrar por duración' }).getByRole('link', { name: '2 a 3 días' }).click()
    await expect(page).toHaveURL(/duracion=varios-dias/)
    await expect(rutas.first()).toBeVisible()
    expect(await rutas.count()).toBeLessThan(total)

    const detalle = page.locator('main details').first()
    await detalle.getByText('Ver paradas e itinerario').click()
    await expect(detalle.locator('ol li').first()).toBeVisible()
    await expect(page.getByRole('heading', { level: 2, name: 'Arma tu propio itinerario' })).toBeVisible()
  })
})

test.describe('Gastronomía', () => {
  test('muestra platos con imagen rotulada como IA y filtra bebidas', async ({ page }) => {
    await page.goto('/gastronomia')
    await expect(page.getByRole('heading', { level: 1, name: 'Dónde comer en Ayacucho' })).toBeVisible()
    await expect(page.getByRole('heading', { level: 3, name: 'Puca picante' })).toBeVisible()
    await expect(page.getByText('Imagen ilustrativa (IA)').first()).toBeVisible()

    await page.getByRole('link', { name: /^Bebidas y macerados/ }).click()
    await expect(page).toHaveURL(/tipo=bebidas/)
    await expect(page.getByRole('heading', { level: 3, name: /Chicha de jora/ })).toBeVisible()
    await expect(page.getByRole('heading', { level: 3, name: 'Puca picante' })).toHaveCount(0)
  })

  test('lista restaurantes del registro y filtra por zona', async ({ page }) => {
    await page.goto('/gastronomia')
    const restaurantes = page.locator('#restaurantes ul > li h3')
    expect(await restaurantes.count()).toBeGreaterThan(50)
    await expect(page.locator('#restaurantes').getByText(/^\d+ restaurantes$/)).toBeVisible()

    await page.getByRole('navigation', { name: 'Zona' }).getByRole('link', { name: /^Quinua \(\d+\)$/ }).click()
    await expect(page).toHaveURL(/zona=quinua/)
    await expect(page.locator('#restaurantes').getByText(/^\d+ restaurantes en Quinua$/)).toBeVisible()
    const distritos = await page.locator('#restaurantes ul > li .text-right').allTextContents()
    expect(distritos.length).toBeGreaterThan(10)
    expect(new Set(distritos)).toEqual(new Set(['Quinua']))

    // Dos tarjetas seguidas no repiten la imagen ilustrativa, también con filtros
    const rutas = (await rutasDeImagen(page, '#restaurantes ul > li img')).map(([, ruta]) => ruta)
    for (let i = 1; i < rutas.length; i++) expect(rutas[i], `tarjetas ${i} y ${i + 1}`).not.toBe(rutas[i - 1])
  })

  test('la ficha de un restaurante muestra categoría y capacidad, sin datos del titular', async ({ page }) => {
    await page.goto('/gastronomia?cat=turistico#restaurantes')
    await page.locator('#restaurantes ul > li h3 a').first().click()
    await expect(page).toHaveURL(/\/prestadores\//)
    const datos = page.locator('main dl').first()
    await expect(datos.getByText('Categoría')).toBeVisible()
    await expect(datos.getByText(/^\d tenedor(es)?$/)).toBeVisible()
    await expect(datos.getByText('Mesas')).toBeVisible()
    await expect(datos.getByText('Sillas')).toBeVisible()
    await expect(page.getByText('Imagen ilustrativa (IA): no muestra este establecimiento.')).toBeVisible()
    const texto = await page.locator('main').innerText()
    expect(texto).not.toMatch(/\bRUC\b|\b(10|20)\d{9}\b|@|\bDNI\b|representante legal/i)
  })
})

test.describe('Directorio y reserva de demostración', () => {
  test('dos tarjetas seguidas del directorio no repiten imagen', async ({ page }) => {
    await page.goto('/prestadores')
    const rutas = (await rutasDeImagen(page, 'main ul > li img')).map(([, ruta]) => ruta)
    expect(rutas.length).toBeGreaterThan(10)
    for (let i = 1; i < rutas.length; i++) {
      expect(rutas[i], `las tarjetas ${i} y ${i + 1} usan la misma imagen`).not.toBe(rutas[i - 1])
    }
  })

  test('busca un hospedaje y abre su solicitud de reserva', async ({ page }) => {
    await page.goto('/prestadores')
    await page.getByLabel('Buscar por nombre o dirección').fill('Sierra Dorada')
    await page.getByRole('button', { name: 'Buscar' }).click()
    await expect(page).toHaveURL(/q=Sierra/)
    await expect(page.locator('main h3')).toHaveCount(1)
    await page.getByRole('link', { name: /Solicitar reserva/ }).click()
    await expect(page).toHaveURL(/\/reservas\?hospedaje=/)
    await expect(page.getByLabel('1. Selecciona el alojamiento')).toHaveValue(/sierra-dorada/)
  })

  test('la reserva de demostración no pide datos personales ni muestra tarifas', async ({ page }) => {
    await page.goto('/reservas')
    await expect(page.getByRole('heading', { level: 1, name: 'Reserva tu estadía en Ayacucho' })).toBeVisible()
    await expect(page.locator('main input[type="email"], main input[type="tel"], main input[type="text"]')).toHaveCount(0)
    await expect(page.getByText('Consultar con el establecimiento')).toBeVisible()

    const llegada = new Date(Date.now() + 10 * 86_400_000).toISOString().slice(0, 10)
    await page.getByLabel('Llegada').fill(llegada)
    await page.getByRole('button', { name: 'Solicitar reserva' }).click()
    await expect(page.locator('main').getByRole('status')).toContainText('Solicitud de demostración lista')
  })
})
