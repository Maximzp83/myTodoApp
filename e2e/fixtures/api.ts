import {
  test as base,
  expect,
  type APIRequestContext,
  type BrowserContext,
  type Page,
} from '@playwright/test'
import { confirmationPath, newEmail } from '../laravel/mail.js'
import { openAccountMenu } from './account.js'

// A browser adds Sec-Fetch-Site itself; the API accepts writes only from its own origin.
const writeHeaders = { Accept: 'application/json', 'Sec-Fetch-Site': 'same-origin' }

/**
 * Faults in the answers of the real Laravel API, for the scenarios it does not produce by
 * itself: a failed save and a slow one. Every other request reaches the API unchanged.
 */
export class ApiFaults {
  /** While true, the API answers every write with a server error. */
  failWrites = false
  private toggleGates = new Map<string, Promise<void>>()

  constructor(private readonly context: BrowserContext) {}

  async install() {
    await this.context.route(
      (url) => url.pathname.startsWith('/api/'),
      async (route) => {
        const request = route.request()
        const todoId = /^\/api\/todos\/([^/]+)$/.exec(new URL(request.url()).pathname)?.[1]
        if (request.method() === 'PATCH' && todoId && 'completed' in record(request.postDataJSON()))
          await this.toggleGates.get(todoId)
        if (this.failWrites && request.method() !== 'GET') {
          await route.fulfill({ status: 500, json: { message: 'Server Error' } })
          return
        }
        await route.fallback()
      },
    )
  }

  /** Holds the saving of the task's check until the returned function is called. */
  async holdTodoToggle(title: string) {
    const response = await this.context.request.get('/api/todos', {
      headers: { Accept: 'application/json' },
    })
    const todos: { id: string; title: string }[] = await response.json()
    const todo = todos.find((item) => item.title === title)
    if (!todo) throw new Error(`Expected a task titled ${title}`)
    const { promise, resolve } = Promise.withResolvers<void>()
    this.toggleGates.set(todo.id, promise)
    return () => {
      this.toggleGates.delete(todo.id)
      resolve()
    }
  }
}

function record(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null ? { ...value } : {}
}

/** Registers an account through the API and confirms it from its email. */
export async function registerAccount(request: APIRequestContext) {
  const email = newEmail()
  const registered = await request.post('/api/register', {
    data: { email, password: 'password123' },
    headers: writeHeaders,
  })
  expect(registered.status()).toBe(201)
  const confirmed = await request.get(await confirmationPath(email), { maxRedirects: 0 })
  expect(confirmed.headers().location).toBe('/')
  return email
}

let accountEmail = ''

export async function login(page: Page, email = accountEmail, password = 'password123') {
  await page.getByLabel('Email', { exact: true }).fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Sign in', exact: true }).last().click()
  // Refresh is enabled once the section has loaded.
  await openAccountMenu(page)
  await expect(page.getByRole('button', { name: 'Refresh', exact: true })).toBeEnabled()
  await page.keyboard.press('Escape')
}

/** What the signed-in account has saved, read from the API (after login). */
export interface StoredData {
  todos(): Promise<{ title: string; note: string | null }[]>
  notes(): Promise<{ title: string; content: string; tabId: string | null; createdAt: string }[]>
  noteTabs(): Promise<{ id: string; name: string }[]>
  /** Saves a note as the version without tabs did: in General, without a title. */
  addNoteWithoutTab(content: string): Promise<void>
}

// The browser context's request client shares the page's session cookie.
function storedIn(request: APIRequestContext): StoredData {
  const read = async <T>(path: string): Promise<T> => {
    const response = await request.get(path, { headers: { Accept: 'application/json' } })
    expect(response.status()).toBe(200)
    return response.json()
  }
  return {
    todos: () => read('/api/todos'),
    notes: () => read('/api/notes'),
    noteTabs: () => read('/api/note-tabs'),
    addNoteWithoutTab: async (content) => {
      const response = await request.post('/api/notes', {
        data: { tabId: null, title: '', content },
        headers: writeHeaders,
      })
      expect(response.status()).toBe(201)
    },
  }
}

export const test = base.extend<{ faults: ApiFaults; account: string; stored: StoredData }>({
  faults: async ({ context }, use) => {
    const faults = new ApiFaults(context)
    await faults.install()
    await use(faults)
  },
  // Each test gets its own confirmed account, so tests share the database without seeing
  // each other's data.
  account: [
    async ({ request }, use) => {
      accountEmail = await registerAccount(request)
      await use(accountEmail)
    },
    { auto: true },
  ],
  stored: async ({ context }, use) => {
    await use(storedIn(context.request))
  },
})
export { expect }
