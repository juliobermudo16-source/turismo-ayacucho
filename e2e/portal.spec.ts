import { expect, test } from '@playwright/test'

// Recorridos del turista por el portal público.

test('la portada carga con el título y el menú principal', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Historia viva')
  const menu = page.getByRole('navigation', { name: 'Principal' })
  for (const enlace of ['Qué visitar', 'Dónde dormir', 'Dónde comer', 'Eventos', 'Mapa', 'Planificador']) {
    await expect(menu.getByRole('link', { name: enlace })).toBeVisible()
  }
})

test('el turista abre un atractivo y ve cómo llegar', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Qué visitar' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Qué visitar' })).toBeVisible()

  const fichas = page.locator('main a[href^="/atractivos/"]')
  await expect(fichas.first()).toBeVisible()
  await fichas.first().click()

  await expect(page).toHaveURL(/\/atractivos\/[a-z0-9-]+$/)
  await expect(page.getByRole('heading', { level: 1 })).not.toBeEmpty()
  const comoLlegar = page.getByRole('link', { name: /Cómo llegar/ })
  await expect(comoLlegar).toHaveAttribute('href', /google\.com\/maps\/dir\//)
})

test('Dónde dormir lista hospedajes del registro del MINCETUR', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Dónde dormir' }).click()
  await expect(page).toHaveURL(/tipo=alojamiento/)
  const fichas = page.locator('main a[href^="/prestadores/"]')
  await expect(fichas.first()).toBeVisible()
  expect(await fichas.count()).toBeGreaterThan(5)
  // Ya no deben quedar prestadores ficticios en el listado
  await expect(page.locator('main').getByText('(demo)')).toHaveCount(0)
})

test('el mapa turístico dibuja el mapa', async ({ page }) => {
  await page.goto('/mapa')
  await expect(page.getByRole('heading', { level: 1, name: 'Mapa turístico' })).toBeVisible()
  await expect(page.locator('.leaflet-container').first()).toBeVisible({ timeout: 15_000 })
})

test('agenda de eventos y planificador cargan', async ({ page }) => {
  await page.goto('/eventos')
  await expect(page.getByRole('heading', { level: 1, name: 'Agenda de eventos' })).toBeVisible()
  await page.goto('/planificador')
  await expect(page.getByRole('heading', { level: 1, name: 'Planificador de itinerarios' })).toBeVisible()
})

test('una ficha que no existe responde 404', async ({ page }) => {
  const respuesta = await page.goto('/atractivos/no-existe-este-lugar')
  expect(respuesta?.status()).toBe(404)
})
