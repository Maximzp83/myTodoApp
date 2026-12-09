import process from 'node:process'
import { defineConfig, devices } from '@playwright/test'

/**
 * End-to-end tests against the real Laravel API in backend/, with its PostgreSQL and
 * Mailpit. Start them first: `docker compose -f backend/compose.yaml up -d`.
 * The app runs with VITE_API_URL=/api, and its server forwards /api to the API.
 * Besides e2e/laravel, it runs the task, category, and note scenarios that do not need
 * the mock API (see e2e/fixtures/cloud.ts).
 */
const port = process.env.CI ? 4174 : 5174
process.env.E2E_BACKEND = 'laravel'

export default defineConfig({
  testDir: './e2e',
  testMatch: ['laravel/**/*.spec.ts', 'vue.spec.ts', 'categories.spec.ts', 'notes.spec.ts'],
  grepInvert: /@mock-only/,
  timeout: 30 * 1000,
  expect: { timeout: 5000 },
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  reporter: process.env.CI ? 'line' : 'html',
  use: {
    baseURL: `http://localhost:${port}`,
    trace: 'on-first-retry',
    headless: !!process.env.CI,
  },
  projects: [{ name: 'laravel', use: { ...devices['Desktop Chrome'], channel: 'chrome' } }],
  webServer: {
    env: { VITE_API_URL: '/api', VITE_BASE_PATH: '/' },
    command: process.env.CI
      ? `npm run build-only && npm run preview -- --port ${port} --strictPort`
      : `npm run dev -- --port ${port} --strictPort`,
    port,
    reuseExistingServer: false,
  },
})
