import { randomUUID } from 'node:crypto'
import process from 'node:process'
import {
  test as base,
  expect,
  type APIRequestContext,
  type BrowserContext,
  type Page,
} from '@playwright/test'
import { confirmationPath, newEmail } from '../laravel/mail.js'
import type { CategoryRow, NoteRow, NoteTabRow, TodoRow } from '../../src/types/database.js'
import { openAccountMenu } from './account.js'

type TestUser = { id: string; email: string; password: string; confirmed: boolean }
type RecordValue = Record<string, unknown>

function record(value: unknown): RecordValue {
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    throw new Error('Expected JSON object')
  return value as RecordValue
}

function records(value: unknown): RecordValue[] {
  if (!Array.isArray(value)) throw new Error('Expected JSON array')
  return value.map(record)
}

function matching(row: RecordValue, params: URLSearchParams) {
  for (const [key, value] of params) {
    if (value.startsWith('eq.') && String(row[key]) !== value.slice(3)) return false
    if (value === 'is.null' && row[key] !== null) return false
  }
  return true
}

// Test-only intercepted API. No request reaches a real Supabase project.
export class TestCloud {
  private toggleGates = new Map<string, Promise<void>>()

  holdTodoToggle(title: string) {
    const todo = this.todos.find((item) => item.title === title)
    if (!todo) throw new Error('Expected task to delay')
    const { promise, resolve } = Promise.withResolvers<void>()
    this.toggleGates.set(todo.id, promise)
    return () => {
      this.toggleGates.delete(todo.id)
      resolve()
    }
  }

  confirm(email: string) {
    const user = this.users.find((item) => item.email === email)
    if (!user) throw new Error('Expected registered user')
    user.confirmed = true
  }
  users: TestUser[] = [
    { id: randomUUID(), email: 'test@example.com', password: 'password123', confirmed: true },
  ]
  todos: TodoRow[] = []
  categories: CategoryRow[] = []
  notes: NoteRow[] = []
  noteTabs: NoteTabRow[] = []
  failWrites = false

  async install(context: BrowserContext) {
    await context.route('https://todo-e2e.invalid/**', async (route) => {
      const request = route.request()
      const url = new URL(request.url())
      const method = request.method()
      const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }
      const respond = (body: unknown, status = 200) =>
        route.fulfill({
          status,
          headers,
          contentType: 'application/json',
          body: JSON.stringify(body),
        })
      if (method === 'OPTIONS') {
        await respond({})
        return
      }
      const body = request.postData() ? record(JSON.parse(request.postData() ?? '{}')) : {}
      const bearer = request.headers().authorization?.replace('Bearer ', '') ?? ''
      const actor = this.users.find((user) => {
        const payload = bearer.split('.')[1]
        if (!payload) return false
        try {
          return record(JSON.parse(Buffer.from(payload, 'base64url').toString())).sub === user.id
        } catch {
          return false
        }
      })

      if (url.pathname === '/auth/v1/signup') {
        let user = this.users.find((item) => item.email === body.email)
        if (!user) {
          user = {
            id: randomUUID(),
            email: String(body.email),
            password: String(body.password),
            confirmed: false,
          }
          this.users.push(user)
        }
        await respond(this.userResponse(user))
        return
      }
      if (url.pathname === '/auth/v1/token') {
        const user = this.users.find((item) =>
          url.searchParams.get('grant_type') === 'refresh_token'
            ? body.refresh_token === `refresh-${item.id}`
            : item.email === body.email && item.password === body.password,
        )
        if (!user) {
          await respond({ message: 'Invalid login credentials' }, 400)
          return
        }
        if (!user.confirmed) {
          await respond({ message: 'Email not confirmed' }, 400)
          return
        }
        await respond(this.session(user))
        return
      }
      if (url.pathname === '/auth/v1/logout') {
        await route.fulfill({ status: 204, headers })
        return
      }
      if (url.pathname === '/auth/v1/user') {
        await respond(
          actor ? this.userResponse(actor) : { message: 'Unauthorized' },
          actor ? 200 : 401,
        )
        return
      }
      if (!actor) {
        await respond({ message: 'Unauthorized' }, 401)
        return
      }
      if (
        url.pathname === '/rest/v1/todos' &&
        method === 'PATCH' &&
        typeof body.completed === 'boolean'
      ) {
        const id = url.searchParams.get('id')?.replace(/^eq\./, '') ?? ''
        await this.toggleGates.get(id)
      }
      if (method !== 'GET' && this.failWrites) {
        await respond({ message: 'Simulated save failure' }, 500)
        return
      }
      const single = request.headers().accept?.includes('application/vnd.pgrst.object+json')

      if (url.pathname === '/rest/v1/rpc/import_browser_data') {
        if (body.expected_user_id !== actor.id) {
          await respond({ message: 'Account changed' }, 403)
          return
        }
        if (
          this.todos.some((todo) => todo.user_id === actor.id) ||
          this.categories.some((category) => category.user_id === actor.id)
        ) {
          await respond({ message: 'Import is available only for an empty account.' }, 400)
          return
        }
        for (const category of records(body.category_rows))
          this.categories.push({
            id: String(category.id),
            user_id: actor.id,
            name: String(category.name),
            created_at: new Date().toISOString(),
          })
        for (const todo of records(body.todo_rows)) this.todos.push(this.todoRow(todo, actor.id))
        await respond(null)
        return
      }
      if (url.pathname === '/rest/v1/rpc/reorder_note') {
        const own = this.notes.filter((note) => note.user_id === actor.id)
        const moved = own.find((note) => note.id === body.moved_note_id)
        const afterId = typeof body.after_note_id === 'string' ? body.after_note_id : null
        if (!moved) {
          await respond({ message: 'The note is no longer available.' }, 400)
          return
        }
        if (
          afterId !== null &&
          (afterId === moved.id || !own.some((note) => note.id === afterId))
        ) {
          await respond({ message: 'Your notes changed. Refresh and try again.' }, 400)
          return
        }
        const ordered = own
          .filter((note) => note !== moved)
          .sort(
            (a, b) =>
              a.position - b.position ||
              b.created_at.localeCompare(a.created_at) ||
              b.id.localeCompare(a.id),
          )
        ordered.splice(
          afterId === null ? 0 : ordered.findIndex((note) => note.id === afterId) + 1,
          0,
          moved,
        )
        for (const [index, note] of ordered.entries()) note.position = index + 1
        await respond(own.map((note) => ({ note_id: note.id, note_position: note.position })))
        return
      }
      if (url.pathname === '/rest/v1/categories') {
        if (method === 'POST') {
          if (body.user_id !== actor.id) {
            await respond({ message: 'Forbidden' }, 403)
            return
          }
          const category = {
            id: randomUUID(),
            user_id: actor.id,
            name: String(body.name),
            created_at: new Date().toISOString(),
          }
          this.categories.push(category)
          await respond(single ? category : [category])
          return
        }
        const selected = this.categories.filter(
          (category) =>
            category.user_id === actor.id && matching({ ...category }, url.searchParams),
        )
        if ((method === 'PATCH' || method === 'DELETE') && single && selected.length !== 1) {
          await respond({ message: 'Category is no longer available' }, 406)
          return
        }
        if (method === 'PATCH') {
          const duplicate = this.categories.some(
            (category) =>
              category.user_id === actor.id &&
              !selected.includes(category) &&
              category.name.toLowerCase() === String(body.name).toLowerCase(),
          )
          if (duplicate) {
            await respond({ message: 'A category with this name already exists.' }, 409)
            return
          }
          for (const category of selected) category.name = String(body.name)
        }
        if (method === 'DELETE') {
          this.categories = this.categories.filter((category) => !selected.includes(category))
          const deletedIds = new Set(selected.map((category) => category.id))
          for (const todo of this.todos)
            if (todo.user_id === actor.id && todo.category_id && deletedIds.has(todo.category_id))
              todo.category_id = null
        }
        await respond(single ? selected[0] : selected)
        return
      }
      if (url.pathname === '/rest/v1/todos') {
        if (method === 'POST') {
          if (body.user_id !== actor.id) {
            await respond({ message: 'Forbidden' }, 403)
            return
          }
          const todo = this.todoRow(body, actor.id)
          this.todos.push(todo)
          await respond(single ? todo : [todo])
          return
        }
        const selected = this.todos.filter(
          (todo) => todo.user_id === actor.id && matching({ ...todo }, url.searchParams),
        )
        if (method === 'PATCH') {
          for (const todo of selected) {
            if (typeof body.completed === 'boolean') todo.completed = body.completed
            if ('category_id' in body)
              todo.category_id = body.category_id === null ? null : String(body.category_id)
            if ('note' in body) todo.note = body.note === null ? null : String(body.note)
          }
          await respond(single ? selected[0] : selected)
          return
        }
        if (method === 'DELETE') this.todos = this.todos.filter((todo) => !selected.includes(todo))
        const offset = Number(url.searchParams.get('offset') ?? 0)
        const limit = Number(url.searchParams.get('limit') ?? 1000)
        await respond(selected.slice(offset, offset + limit))
        return
      }
      if (url.pathname === '/rest/v1/note_tabs') {
        const duplicate = (name: unknown, except?: NoteTabRow) =>
          this.noteTabs.some(
            (tab) =>
              tab.user_id === actor.id &&
              tab !== except &&
              tab.name.toLowerCase() === String(name).toLowerCase(),
          )
        if (method === 'POST') {
          if (body.user_id !== actor.id) {
            await respond({ message: 'Forbidden' }, 403)
            return
          }
          if (duplicate(body.name)) {
            await respond({ message: 'A tab with this name already exists.' }, 409)
            return
          }
          const tab = {
            id: randomUUID(),
            user_id: actor.id,
            name: String(body.name),
            created_at: new Date().toISOString(),
          }
          this.noteTabs.push(tab)
          await respond(single ? tab : [tab])
          return
        }
        const selected = this.noteTabs.filter(
          (tab) => tab.user_id === actor.id && matching({ ...tab }, url.searchParams),
        )
        if ((method === 'PATCH' || method === 'DELETE') && single && selected.length !== 1) {
          await respond({ message: 'Note tab is no longer available' }, 406)
          return
        }
        if (method === 'PATCH') {
          if (selected.some((tab) => duplicate(body.name, tab))) {
            await respond({ message: 'A tab with this name already exists.' }, 409)
            return
          }
          for (const tab of selected) tab.name = String(body.name)
        }
        if (method === 'DELETE') {
          this.noteTabs = this.noteTabs.filter((tab) => !selected.includes(tab))
          const deletedIds = new Set(selected.map((tab) => tab.id))
          for (const note of this.notes)
            if (note.user_id === actor.id && note.tab_id && deletedIds.has(note.tab_id))
              note.tab_id = null
        }
        await respond(single ? selected[0] : selected)
        return
      }
      if (url.pathname === '/rest/v1/notes') {
        if (method === 'POST') {
          if (body.user_id !== actor.id) {
            await respond({ message: 'Forbidden' }, 403)
            return
          }
          const tabId = typeof body.tab_id === 'string' ? body.tab_id : null
          if (tabId && !this.noteTabs.some((tab) => tab.id === tabId && tab.user_id === actor.id)) {
            await respond({ message: 'Note tab is no longer available' }, 409)
            return
          }
          const note = {
            id: randomUUID(),
            user_id: actor.id,
            title: typeof body.title === 'string' ? body.title : '',
            body: typeof body.body === 'string' ? body.body : '',
            tab_id: tabId,
            created_at: new Date().toISOString(),
            // Like the database default: a new note comes before all existing ones.
            position: -Date.now(),
          }
          this.notes.push(note)
          await respond(single ? note : [note])
          return
        }
        const selected = this.notes
          .filter((note) => note.user_id === actor.id && matching({ ...note }, url.searchParams))
          .sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id))
        if (method === 'PATCH') {
          const tabId = typeof body.tab_id === 'string' ? body.tab_id : null
          if (tabId && !this.noteTabs.some((tab) => tab.id === tabId && tab.user_id === actor.id)) {
            await respond({ message: 'Note tab is no longer available' }, 409)
            return
          }
          for (const note of selected) {
            if (typeof body.title === 'string') note.title = body.title
            if (typeof body.body === 'string') note.body = body.body
            if ('tab_id' in body) note.tab_id = tabId
          }
          await respond(single ? selected[0] : selected)
          return
        }
        if (method === 'DELETE') this.notes = this.notes.filter((note) => !selected.includes(note))
        const offset = Number(url.searchParams.get('offset') ?? 0)
        const limit = Number(url.searchParams.get('limit') ?? 1000)
        await respond(selected.slice(offset, offset + limit))
        return
      }
      await respond({ message: 'Unknown mock endpoint' }, 404)
    })
  }

  private userResponse(user: TestUser) {
    return {
      id: user.id,
      email: user.email,
      aud: 'authenticated',
      role: 'authenticated',
      app_metadata: { provider: 'email', providers: ['email'] },
      user_metadata: {},
      identities: [],
      created_at: new Date().toISOString(),
    }
  }

  private session(user: TestUser) {
    const expires = Math.floor(Date.now() / 1000) + 3600
    const encode = (data: unknown) => Buffer.from(JSON.stringify(data)).toString('base64url')
    return {
      access_token: `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ sub: user.id, role: 'authenticated', aud: 'authenticated', exp: expires })}.test`,
      token_type: 'bearer',
      expires_in: 3600,
      expires_at: expires,
      refresh_token: `refresh-${user.id}`,
      user: this.userResponse(user),
    }
  }

  private todoRow(value: RecordValue, userId: string): TodoRow {
    return {
      id: typeof value.id === 'string' ? value.id : randomUUID(),
      user_id: userId,
      title: String(value.title),
      completed: value.completed === true,
      created_at:
        typeof value.created_at === 'string' ? value.created_at : new Date().toISOString(),
      priority_id: Number(value.priority_id ?? 2),
      category_id: typeof value.category_id === 'string' ? value.category_id : null,
      note: typeof value.note === 'string' ? value.note : null,
    }
  }
}

export async function login(page: Page, email = accountEmail, password = 'password123') {
  await page.getByLabel('Email', { exact: true }).fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Sign in', exact: true }).last().click()
  // Refresh is enabled once the section has loaded.
  await openAccountMenu(page)
  await expect(page.getByRole('button', { name: 'Refresh', exact: true })).toBeEnabled()
  await page.keyboard.press('Escape')
}

// playwright.laravel.config.ts runs some of these tests against the real Laravel API.
// There the mock stays installed but unused, and tests tagged @mock-only are skipped.
const usesLaravel = process.env.E2E_BACKEND === 'laravel'
let accountEmail = 'test@example.com'

async function registerConfirmedAccount(request: APIRequestContext) {
  const email = newEmail()
  const registered = await request.post('/api/register', {
    data: { email, password: 'password123' },
    // A browser adds this header itself; the API accepts writes only from its own origin.
    headers: { Accept: 'application/json', 'Sec-Fetch-Site': 'same-origin' },
  })
  expect(registered.status()).toBe(201)
  const confirmed = await request.get(await confirmationPath(email), { maxRedirects: 0 })
  expect(confirmed.headers().location).toBe('/')
  return email
}

/** What the signed-in account has saved, read from the API in use (after login). */
export interface StoredData {
  todos(): Promise<{ title: string; note: string | null }[]>
  notes(): Promise<{ title: string; content: string; tabId: string | null; createdAt: string }[]>
  noteTabs(): Promise<{ id: string; name: string }[]>
  /** Saves a note as the version without tabs did: in General, without a title. */
  addNoteWithoutTab(content: string): Promise<void>
}

function storedInMock(cloud: TestCloud): StoredData {
  return {
    todos: async () => cloud.todos.map(({ title, note }) => ({ title, note })),
    notes: async () =>
      cloud.notes.map((note) => ({
        title: note.title,
        content: note.body,
        tabId: note.tab_id,
        createdAt: note.created_at,
      })),
    noteTabs: async () => cloud.noteTabs.map(({ id, name }) => ({ id, name })),
    addNoteWithoutTab: async (content) => {
      cloud.notes.push({
        id: randomUUID(),
        user_id: cloud.users[0]?.id ?? '',
        title: '',
        body: content,
        tab_id: null,
        created_at: '2026-10-01T09:00:00.000Z',
        position: 1,
      })
    },
  }
}

// The browser context's request client shares the page's session cookie.
function storedInLaravel(request: APIRequestContext): StoredData {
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
        headers: { Accept: 'application/json', 'Sec-Fetch-Site': 'same-origin' },
      })
      expect(response.status()).toBe(201)
    },
  }
}

export const test = base.extend<{ cloud: TestCloud; account: string; stored: StoredData }>({
  cloud: [
    async ({ context }, use) => {
      const cloud = new TestCloud()
      await cloud.install(context)
      await use(cloud)
    },
    { auto: true },
  ],
  // With the Laravel API each test gets its own confirmed account, so tests share the
  // database without seeing each other's data. The mock has test@example.com.
  account: [
    async ({ request }, use) => {
      accountEmail = usesLaravel ? await registerConfirmedAccount(request) : 'test@example.com'
      await use(accountEmail)
    },
    { auto: true },
  ],
  stored: async ({ cloud, context }, use) => {
    await use(usesLaravel ? storedInLaravel(context.request) : storedInMock(cloud))
  },
})
export { expect }
