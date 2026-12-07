import { expect, test } from '@playwright/test'

// Fichas de evento y de prestador rediseñadas, y el mapa turístico (fondos, grupos y pantalla completa).

test.describe('Ficha de evento', () => {
  test('muestra la portada, los datos, el mapa con atractivos cercanos y el calendario', async ({ page }) => {
    await page.goto('/eventos/semana-santa-ayacucho-2027')
    await expect(page.getByRole('heading', { level: 1, name: 'Semana Santa de Ayacucho' })).toBeVisible()
    await expect(page.getByRole('heading', { level: 2, name: 'Sobre la festividad' })).toBeVisible()
    await expect(page.getByText(/Imagen del lugar: /)).toBeVisible()
    await expect(page.getByRole('link', { name: 'Agregar a Google Calendar' })).toHaveAttribute('href', /calendar\.google\.com/)

    await expect(page.getByRole('heading', { level: 2, name: 'Dónde se celebra' })).toBeVisible()
    await expect(page.locator('.leaflet-container')).toBeVisible({ timeout: 15_000 })
    await expect(page.locator('.mapa-pin').first()).toBeVisible()
    expect(await page.locator('.mapa-pin--secundario').count()).toBeGreaterThan(0)
    await expect(page.getByRole('heading', { level: 2, name: 'Qué visitar cerca' })).toBeVisible()
  })

  test('un evento en varias localidades avisa que el punto es una referencia y usa el fondo de relieve', async ({ page }) => {
    await page.goto('/eventos/danza-de-tijeras-2027')
    await expect(page.getByText('el punto del mapa es una referencia', { exact: false })).toBeVisible()
    await expect(page.locator('img.leaflet-tile[src*="opentopomap"]').first()).toBeAttached({ timeout: 15_000 })
  })
})

test.describe('Ficha de prestador', () => {
  test('un hospedaje del MINCETUR muestra sus datos de registro, la reserva y qué visitar cerca', async ({ page }) => {
    await page.goto('/prestadores/dm-hoteles-ayacucho-ayacucho')
    await expect(page.getByRole('heading', { level: 1, name: 'Dm Hoteles Ayacucho' })).toBeVisible()
    await expect(page.locator('header').getByText('✓ Registro MINCETUR')).toBeVisible()
    await expect(page.getByText('Imagen ilustrativa (IA): no muestra este establecimiento.')).toBeVisible()
    const datos = page.locator('main dl').first()
    await expect(datos.getByText('Habitaciones')).toBeVisible()
    await expect(datos.getByText('67', { exact: true })).toBeVisible()

    // Sin dirección publicada: el mapa muestra los atractivos de la ciudad, no un punto inventado
    await expect(page.getByRole('heading', { level: 2, name: 'Qué visitar en la ciudad de Huamanga' })).toBeVisible()
    await expect(page.locator('.leaflet-container')).toBeVisible({ timeout: 15_000 })

    await page.locator('header').getByRole('link', { name: 'Solicitar reserva' }).click()
    await expect(page).toHaveURL(/\/reservas\?hospedaje=dm-hoteles-ayacucho-ayacucho/)
  })

  test('un restaurante con ubicación muestra cómo llegar', async ({ page }) => {
    await page.goto('/prestadores/sukre-restaurante-ayacucho')
    await expect(page.getByRole('heading', { level: 1, name: 'Sukre' })).toBeVisible()
    await expect(page.getByRole('heading', { level: 2, name: 'Ubicación' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Cómo llegar', exact: true })).toHaveAttribute('href', /google\.com\/maps\/dir\//)
  })
})

test.describe('Mapa turístico', () => {
  test('agrupa lugares, filtra por capa y por nombre, y se abre en pantalla completa', async ({ page }) => {
    await page.goto('/mapa')
    await expect(page.locator('.leaflet-container')).toBeVisible({ timeout: 15_000 })
    await expect(page.locator('.mapa-grupo').first()).toBeVisible()

    const contador = page.getByText(/^\d+ (lugar|lugares) en el mapa$/)
    const total = Number((await contador.textContent())?.match(/\d+/)?.[0])
    const capas = page.getByRole('group', { name: 'Capas del mapa' })
    const eventos = capas.getByRole('button', { name: /^Eventos/ })
    await expect(eventos).toHaveAttribute('aria-pressed', 'true')
    await eventos.click()
    await expect(eventos).toHaveAttribute('aria-pressed', 'false')
    await expect.poll(async () => Number((await contador.textContent())?.match(/\d+/)?.[0])).toBeLessThan(total)

    await page.getByLabel('Buscar un lugar en el mapa').fill('Vilcashuaman')
    await expect(contador).toHaveText('1 lugar en el mapa')

    await page.getByRole('button', { name: 'Ver el mapa en pantalla completa' }).click()
    await expect(page.getByRole('dialog', { name: 'Mapa turístico de Ayacucho' })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
  })
})
