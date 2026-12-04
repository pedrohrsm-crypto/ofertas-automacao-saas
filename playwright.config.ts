import { defineConfig, devices } from '@playwright/test'

const PORTA = 3100
const URL_BASE = `http://localhost:${PORTA}`

// O e2e roda contra o build de produção: rode `npm run build` antes (o CI já faz isso).
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { baseURL: URL_BASE, trace: 'off' },
  projects: [
    { name: 'celular-360', use: { ...devices['Desktop Chrome'], viewport: { width: 360, height: 740 } } },
    { name: 'desktop-1280', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
  ],
  webServer: {
    command: `npm run start -- --port ${PORTA}`,
    url: URL_BASE,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
})
