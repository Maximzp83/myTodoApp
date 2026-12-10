import type { Page } from '@playwright/test'

/** Opens the "⋯" menu of a task: its date, its category and Delete are in it. */
export async function openTaskActions(page: Page, title: string) {
  const button = page.getByRole('button', { name: `Actions for ${title}`, exact: true })
  if ((await button.getAttribute('aria-expanded')) !== 'true') await button.click()
}

/** Chooses a priority, or All priorities, in the Priority filter menu. */
export async function filterByPriority(page: Page, name: string) {
  await page.getByRole('button', { name: /^Priority/ }).click()
  await page.getByRole('button', { name, exact: true }).click()
}
