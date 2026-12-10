import type { Page } from '@playwright/test'

/** Opens the account menu in the top bar: the email, Refresh and Sign out are in it. */
export async function openAccountMenu(page: Page) {
  const button = page.getByRole('button', { name: 'Account', exact: true })
  if ((await button.getAttribute('aria-expanded')) !== 'true') await button.click()
}

export async function refresh(page: Page) {
  await openAccountMenu(page)
  await page.getByRole('button', { name: 'Refresh', exact: true }).click()
}

export async function signOut(page: Page) {
  await openAccountMenu(page)
  await page.getByRole('button', { name: 'Sign out', exact: true }).click()
}
