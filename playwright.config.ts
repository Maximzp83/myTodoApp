import process from 'node:process'
import { defineConfig, devices } from '@playwright/test'

/**
 * End-to-end tests against the real Laravel API in backend/, with its PostgreSQL and
 * Mailpit. Start them first: `docker compose -f backend/compose.yaml up -d`.
 * The app runs with VITE_API_URL=/api, and its server forwards /api to the API. Scenarios
 * the API does not produce by itself, such as a failed save, come from e2e/fixtures/api.ts.
 * See https://playwright.dev/docs/test-configuration.
 */
const port = process.env.CI ? 4174 : 5174

export default defineConfig({
  testDir: './e2e',
  timeout: 30 * 1000,
  expect: { timeout: 5000 },
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  // The tests share one API and database; they run one at a time, as the Laravel ones did.
  workers: 1,
  reporter: process.env.CI ? 'line' : 'html',
  use: {
    baseURL: `http://localhost:${port}`,
    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: 'on-first-retry',
    headless: !!process.env.CI,
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
    { name: 'chrome', use: { ...devices['Desktop Chrome'], channel: 'chrome' } },
  ],
  webServer: {
    env: { VITE_API_URL: '/api', VITE_BASE_PATH: '/' },
    /**
     * The dev server locally for a faster feedback loop, the preview server on CI for more
     * realistic testing.
     */
    command: process.env.CI
      ? `npm run build-only && npm run preview -- --port ${port} --strictPort`
      : `npm run dev -- --port ${port} --strictPort`,
    port,
    reuseExistingServer: false,
  },
})
