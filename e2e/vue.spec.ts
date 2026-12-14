import { test, expect, login } from './fixtures/api.js'
import { filterByPriority, openTaskActions } from './fixtures/tasks.js'
import { refresh } from './fixtures/account.js'
import { holdList } from './fixtures/network.js'

test.beforeEach(async ({ page }) => {
  await page.goto('/tasks')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await login(page)
})

test('manages, filters, and persists Todos', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Notivo' })).toBeVisible()

  const input = page.getByLabel('New Todo')
  await input.fill('  First task  ')
  await page.getByLabel('Priority', { exact: true }).selectOption({ label: 'Critical' })
  await page.getByRole('button', { name: 'Add Todo' }).click()
  await input.fill('Second task')
  await page.getByRole('button', { name: 'Add Todo' }).click()

  await expect(page.getByText('First task', { exact: true })).toBeVisible()
  await expect(
    page
      .getByRole('listitem')
      .filter({ hasText: 'First task' })
      .getByText('Critical', { exact: true }),
  ).toBeVisible()
  await expect(page.getByText('Second task', { exact: true })).toBeVisible()
  await expect(page.getByText('2 items left')).toBeVisible()

  await filterByPriority(page, 'Critical')
  await expect(page.getByText('First task', { exact: true })).toBeVisible()
  await expect(page.getByText('Second task', { exact: true })).toBeHidden()

  await filterByPriority(page, 'Normal')
  await expect(page.getByText('First task', { exact: true })).toBeHidden()
  await expect(page.getByText('Second task', { exact: true })).toBeVisible()

  await filterByPriority(page, 'All priorities')

  const firstTodo = page.getByRole('checkbox', { name: 'First task' })
  await firstTodo.click()
  await expect(firstTodo).toBeChecked()
  await expect(page.getByText('1 item left')).toBeVisible()

  await page.getByRole('button', { name: 'Active', exact: true }).click()
  await expect(page.getByText('First task', { exact: true })).toBeHidden()
  await expect(page.getByText('Second task', { exact: true })).toBeVisible()

  await page.getByRole('button', { name: 'Completed', exact: true }).click()
  await expect(page.getByText('First task', { exact: true })).toBeVisible()
  await expect(page.getByText('Second task', { exact: true })).toBeHidden()

  await page.getByRole('button', { name: 'All', exact: true }).click()
  await page.reload()
  await expect(page.getByRole('checkbox', { name: 'First task' })).toBeChecked()
  await expect(
    page
      .getByRole('listitem')
      .filter({ hasText: 'First task' })
      .getByText('Critical', { exact: true }),
  ).toBeVisible()
  await expect(page.getByText('Second task', { exact: true })).toBeVisible()

  await openTaskActions(page, 'Second task')
  await page.getByRole('button', { name: 'Delete Second task' }).click()
  await expect(page.getByText('Second task', { exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Clear completed' }).click()

  await expect(page.getByRole('list', { name: 'Todo list' })).toHaveCount(0)
  await expect(page.getByText('0 items left')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Clear completed' })).toHaveCount(0)
})

// The API dates new tasks itself, so the test gives three of them older dates in its answers.
test('sorts tasks by creation date, oldest first by default', async ({ page }) => {
  const createdAt: Record<string, string> = {
    'Oldest task': '2025-01-01T10:00:00.000000Z',
    'Middle task': '2025-01-02T10:00:00.000000Z',
    'Newest task': '2025-01-03T10:00:00.000000Z',
  }
  await page.route('**/api/todos', async (route) => {
    if (route.request().method() !== 'GET') return route.fallback()
    // Uncompressed: Firefox asks for zstd, which Playwright does not unpack.
    const response = await route.fetch({
      headers: { ...route.request().headers(), 'accept-encoding': 'identity' },
    })
    const todos: { title: string; createdAt: string }[] = await response.json()
    await route.fulfill({
      response,
      json: todos.map((todo) => ({ ...todo, createdAt: createdAt[todo.title] ?? todo.createdAt })),
    })
  })
  for (const title of ['Newest task', 'Oldest task', 'Middle task']) {
    await page.getByLabel('New Todo').fill(title)
    await page.getByRole('button', { name: 'Add Todo' }).click()
    await expect(page.getByRole('checkbox', { name: title, exact: true })).toBeVisible()
  }
  await page.getByRole('checkbox', { name: 'Newest task', exact: true }).check()
  await refresh(page)

  const items = page.getByRole('list', { name: 'Todo list' }).getByRole('listitem')
  await expect(items).toHaveCount(3)
  await expect(items).toContainText(['Oldest task', 'Middle task', 'Newest task'])
  const expectedDate = await page.evaluate(
    (createdAt) =>
      new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(createdAt)),
    '2025-01-01T10:00:00.000Z',
  )
  await openTaskActions(page, 'Oldest task')
  await expect(items.first().locator('time')).toHaveText(expectedDate)
  await page.keyboard.press('Escape')

  const sort = page.getByLabel('Sort', { exact: true })
  await sort.selectOption({ label: 'Newest first' })
  await expect(items).toContainText(['Newest task', 'Middle task', 'Oldest task'])
  await page.getByRole('button', { name: 'Active', exact: true }).click()
  await expect(items).toHaveCount(2)
  await expect(items).toContainText(['Middle task', 'Oldest task'])

  await page.reload()
  await expect(sort.locator('option:checked')).toHaveText('Oldest first')
  await page.getByLabel('New Todo').fill('Fresh task')
  await page.getByRole('button', { name: 'Add Todo' }).click()
  await expect(items).toHaveCount(4)
  await expect(items).toContainText(['Oldest task', 'Middle task', 'Newest task', 'Fresh task'])
})

test('works on a phone with bottom navigation, a + button, and sheets', async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const sections = page.getByRole('navigation', { name: 'Sections' })
  const sectionsBox = await sections.boundingBox()
  expect(Math.round((sectionsBox?.y ?? 0) + (sectionsBox?.height ?? 0))).toBe(844)
  await expect(page.getByLabel('New Todo', { exact: true })).toBeHidden()

  const addSheet = page.getByRole('dialog', { name: 'New task' })
  for (const title of ['Phone task', 'Done on the phone']) {
    await page.getByRole('button', { name: 'New task', exact: true }).click()
    await expect(addSheet.getByLabel('New Todo', { exact: true })).toBeFocused()
    await addSheet.getByLabel('New Todo', { exact: true }).fill(title)
    await addSheet.getByRole('button', { name: 'Add Todo', exact: true }).click()
    await expect(addSheet).toBeHidden()
    await expect(page.getByRole('checkbox', { name: title, exact: true })).toBeVisible()
  }
  await page.getByRole('checkbox', { name: 'Done on the phone', exact: true }).click()

  await page.getByRole('button', { name: 'Filters', exact: true }).click()
  const filterSheet = page.getByRole('dialog', { name: 'Filters' })
  await filterSheet.getByRole('button', { name: 'Active', exact: true }).click()
  await filterSheet.getByRole('button', { name: 'Close', exact: true }).click()
  await expect(filterSheet).toBeHidden()
  await expect(page.getByRole('checkbox', { name: 'Done on the phone', exact: true })).toHaveCount(
    0,
  )
  await expect(page.getByRole('checkbox', { name: 'Phone task', exact: true })).toBeVisible()
  await page.screenshot({ path: testInfo.outputPath('tasks-phone-light.png'), fullPage: true })

  await page.getByRole('button', { name: 'Filters', exact: true }).click()
  await page.keyboard.press('Escape')
  await expect(filterSheet).toBeHidden()

  await sections.getByRole('link', { name: 'Notes', exact: true }).click()
  await expect(page).toHaveURL('/')
  await page.getByRole('button', { name: 'New note', exact: true }).click()
  const noteDialog = page.getByRole('dialog', { name: 'New note' })
  await noteDialog.getByLabel('Title', { exact: true }).fill('Phone note')
  await noteDialog.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.getByRole('button', { name: /^Phone note/ })).toBeVisible()
  await page.getByRole('button', { name: 'Enable dark theme' }).click()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  )
  await page.screenshot({ path: testInfo.outputPath('notes-phone-dark.png'), fullPage: true })
})

test('offers a next step when the task list is empty', async ({ page }) => {
  await expect(page.getByText('No tasks here yet.', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Add a task', exact: true }).click()
  const input = page.getByLabel('New Todo', { exact: true })
  await expect(input).toBeFocused()
  await input.fill('Only task')
  await page.getByRole('button', { name: 'Add Todo', exact: true }).click()
  await page.getByRole('checkbox', { name: 'Only task', exact: true }).click()

  await page.getByRole('button', { name: 'Active', exact: true }).click()
  await expect(page.getByText('No tasks match these filters.', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Show all tasks', exact: true }).click()
  await expect(page.getByRole('checkbox', { name: 'Only task', exact: true })).toBeChecked()
  await expect(page.getByRole('button', { name: 'All', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(page.getByRole('tabpanel')).toBeFocused()
})

test('turns transitions off when the system asks for reduced motion', async ({ page }) => {
  const addTodo = page.getByRole('button', { name: 'Add Todo', exact: true })
  // In seconds. Browsers write 0.01ms differently: 1e-05s or 0.00001s.
  const duration = () =>
    addTodo.evaluate((button) => Number.parseFloat(getComputedStyle(button).transitionDuration))
  await expect.poll(duration).toBeGreaterThan(0.001)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect.poll(duration).toBeLessThan(0.001)
})

test('opens dialogs without motion when the system asks for reduced motion', async ({ page }) => {
  await page.getByLabel('New Todo', { exact: true }).fill('Buy milk')
  await page.getByRole('button', { name: 'Add Todo', exact: true }).click()
  const addNote = page.getByRole('button', { name: 'Add note to Buy milk', exact: true })
  const dialog = page.getByRole('dialog', { name: 'Buy milk' })
  const animation = () => dialog.evaluate((element) => getComputedStyle(element).animationName)
  await addNote.click()
  expect(await animation()).toBe('dialog-in')
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await addNote.click()
  expect(await animation()).toBe('none')
})

test('keeps the sky at the top of the window while the page scrolls', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 400 })
  for (const title of ['One', 'Two', 'Three', 'Four', 'Five', 'Six']) {
    await page.getByLabel('New Todo', { exact: true }).fill(title)
    await page.getByRole('button', { name: 'Add Todo', exact: true }).click()
    await expect(page.getByRole('checkbox', { name: title, exact: true })).toBeVisible()
  }
  // A pixel of the empty margin left of the page, near the top of the window and lower down.
  const pixel = (y: number) => page.screenshot({ clip: { x: 20, y, width: 1, height: 1 } })
  const top = await pixel(100)
  expect(top.equals(await pixel(380))).toBe(false)

  await page.evaluate(() => window.scrollTo(0, 150))
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(150)
  expect((await pixel(100)).equals(top)).toBe(true)
})

test('rings the checkbox of a task in the color of its priority', async ({ page }) => {
  await page.getByLabel('New Todo', { exact: true }).fill('Urgent call')
  await page.getByLabel('Priority', { exact: true }).selectOption({ label: 'Critical' })
  await page.getByRole('button', { name: 'Add Todo', exact: true }).click()
  const row = page.getByRole('listitem').filter({ hasText: 'Urgent call' })
  const checkbox = row.getByRole('checkbox', { name: 'Urgent call', exact: true })
  const critical = await row
    .getByText('Critical', { exact: true })
    .evaluate((label) => getComputedStyle(label).color)
  await expect(checkbox).toHaveCSS('border-top-color', critical)
  await expect(checkbox).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')

  await checkbox.check()
  await expect(checkbox).toHaveCSS('background-color', critical)
})

test('keeps a task draft and closes the sheet when the screen changes layout', async ({ page }) => {
  await page.getByLabel('New Todo', { exact: true }).fill('Draft before turning')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: 'New task', exact: true }).click()
  const addSheet = page.getByRole('dialog', { name: 'New task' })
  await expect(addSheet.getByLabel('New Todo', { exact: true })).toHaveValue('Draft before turning')

  // A phone turned sideways is wider than the phone layout.
  await page.setViewportSize({ width: 844, height: 390 })
  await expect(addSheet).toBeHidden()
  await expect(page.getByLabel('New Todo', { exact: true })).toHaveValue('Draft before turning')
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(addSheet).toBeHidden()
})

test('serves every icon that the page links to', async ({ page, request }) => {
  const hrefs = await page
    .locator('link[rel="icon"], link[rel="apple-touch-icon"]')
    .evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''))
  expect(hrefs).toHaveLength(3)
  for (const href of hrefs) {
    const response = await request.get(href)
    expect(response.ok(), href).toBe(true)
    expect(response.headers()['content-type'], href).toMatch(/^image\//)
  }
})

test('says that the tasks are loading until they arrive', async ({ page }) => {
  const release = await holdList(page, 'todos')
  await page.reload()
  const loading = page.getByRole('status').filter({ hasText: 'Loading tasks…' })
  await expect(loading).toBeVisible()
  await expect(page.getByText('No tasks here yet.')).toBeHidden()
  await expect(page.getByText('0 items left')).toBeHidden()

  release()
  await expect(loading).toBeHidden()
  await expect(page.getByText('No tasks here yet.')).toBeVisible()
  await expect(page.getByText('0 items left')).toBeVisible()
})
