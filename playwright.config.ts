import { defineConfig, devices } from '@playwright/test'

/**
 * Pruebas End to End (E2E). Recorren el sitio como lo haría una persona.
 * Por defecto apuntan a producción; para probar otro entorno:
 *   E2E_BASE_URL=http://localhost:3000 npx playwright test
 * Solo leen páginas públicas y comprueban el bloqueo del panel: no escriben datos.
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { outputFolder: 'playwright-report', open: 'never' }]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'https://juliosis.lat',
    locale: 'es-PE',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [
    // Usa el Chrome instalado en la máquina (no descarga navegadores).
    { name: 'chrome-escritorio', use: { ...devices['Desktop Chrome'], channel: 'chrome' } },
    { name: 'chrome-movil', use: { ...devices['Pixel 7'], channel: 'chrome' } },
  ],
})
