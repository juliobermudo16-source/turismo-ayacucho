import { expect, test } from '@playwright/test'

// Controles de acceso y cabeceras de seguridad, vistos desde el navegador.

test('el panel exige iniciar sesión', async ({ page }) => {
  await page.goto('/admin')
  await expect(page).toHaveURL(/\/admin\/login/)
  await expect(page.getByRole('heading', { level: 1, name: 'Acceso administrativo' })).toBeVisible()
})

test('el botón del ojo muestra y oculta la contraseña', async ({ page }) => {
  await page.goto('/admin/login')
  const campo = page.getByLabel('Contraseña', { exact: true })
  await expect(campo).toHaveAttribute('type', 'password')

  await page.getByRole('button', { name: 'Mostrar contraseña' }).click()
  await expect(campo).toHaveAttribute('type', 'text')

  await page.getByRole('button', { name: 'Ocultar contraseña' }).click()
  await expect(campo).toHaveAttribute('type', 'password')
})

test('la recuperación de contraseña está disponible desde el acceso', async ({ page }) => {
  await page.goto('/admin/login')
  await page.getByRole('link', { name: /Olvidaste tu contraseña/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Recuperar contraseña' })).toBeVisible()
})

test('la portada envía las cabeceras de seguridad', async ({ request }) => {
  const res = await request.get('/')
  expect(res.status()).toBe(200)
  const h = res.headers()
  expect(h['strict-transport-security']).toContain('max-age=')
  expect(h['x-frame-options']).toBe('DENY')
  expect(h['x-content-type-options']).toBe('nosniff')
  expect(h['content-security-policy']).toContain("default-src 'self'")
})

test('las páginas del panel no se guardan en caché', async ({ request }) => {
  const res = await request.get('/admin/login')
  expect(res.headers()['cache-control']).toContain('no-store')
})

test('robots.txt excluye el panel y la API, y el sitemap existe', async ({ request }) => {
  const robots = await (await request.get('/robots.txt')).text()
  expect(robots).toContain('Disallow: /admin')
  expect(robots).toContain('Disallow: /api/')
  expect((await request.get('/sitemap.xml')).status()).toBe(200)
})
