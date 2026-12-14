import type { Page } from '@playwright/test'

/**
 * Holds the request that lists the tasks or the notes until the returned function is called.
 */
export async function holdList(page: Page, resource: 'todos' | 'notes') {
  let release = () => {}
  const released = new Promise<void>((resolve) => (release = resolve))
  const path = new RegExp(`/api/${resource}$`)
  await page.route(
    (url) => path.test(url.pathname),
    async (route) => {
      if (route.request().method() === 'GET') await released
      await route.fallback()
    },
  )
  return release
}
