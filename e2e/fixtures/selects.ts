import type { Page } from '@playwright/test'

/**
 * Whether the browser styles the list of a select (appearance: base-select). Elsewhere the list
 * is the system one, which a test cannot reach.
 */
export function stylesSelectLists(page: Page) {
  return page.evaluate(() => CSS.supports('appearance', 'base-select'))
}
