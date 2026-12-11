import type { Locator, Page } from '@playwright/test'
import { test, expect, login } from './fixtures/cloud.js'
import { refresh } from './fixtures/account.js'
import { stylesSelectLists } from './fixtures/selects.js'
import { holdList } from './fixtures/network.js'

async function openNotes(page: Page) {
  await page.getByRole('link', { name: 'Notes', exact: true }).click()
  await expect(page).toHaveURL('/')
  await expect(page.getByRole('button', { name: 'New note', exact: true })).toBeEnabled()
}

async function createTab(page: Page, name: string) {
  await page.getByRole('button', { name: 'New tab', exact: true }).click()
  await page.getByLabel('New tab', { exact: true }).fill(name)
  await page.getByRole('button', { name: 'Create tab', exact: true }).click()
  await expect(page.getByRole('tab', { name, exact: true })).toHaveAttribute(
    'aria-selected',
    'true',
  )
}

async function createNote(page: Page, title: string, content: string) {
  await page.getByRole('button', { name: 'New note', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'New note' })
  await dialog.getByLabel('Title', { exact: true }).fill(title)
  await dialog.getByLabel('Content', { exact: true }).fill(content)
  await dialog.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(dialog).toBeHidden()
  await expect(page.getByRole('button', { name: new RegExp(`^${title}`) })).toBeFocused()
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await login(page)
})

test('starts on Notes, keeps Tasks at /tasks, and sends old Notes links to the start', async ({
  page,
}) => {
  const notesShown = () =>
    expect(page.getByRole('button', { name: 'New note', exact: true })).toBeEnabled()
  const tasksShown = () => expect(page.getByLabel('New Todo', { exact: true })).toBeVisible()

  await expect(page).toHaveURL('/')
  await notesShown()
  await expect(page.getByRole('navigation', { name: 'Sections' }).getByRole('link')).toHaveText([
    'Notes',
    'Tasks',
  ])
  await page.getByRole('link', { name: 'Tasks', exact: true }).click()
  await expect(page).toHaveURL('/tasks')
  await tasksShown()
  await page.reload()
  await tasksShown()

  // Each link has another path than the page before it, so the app loads anew, as from a
  // bookmark; going from / to /#/notes would only move to an anchor.
  for (const oldLink of ['/#/notes', '/notes']) {
    await page.goto(oldLink)
    await expect(page).toHaveURL('/')
    await notesShown()
  }
})

test('says that the notes are loading until they arrive', async ({ page }) => {
  const release = await holdList(page, 'notes')
  await page.reload()
  const loading = page.getByRole('status').filter({ hasText: 'Loading notes…' })
  await expect(loading).toBeVisible()
  await expect(page.getByText('No notes in this tab yet.')).toBeHidden()

  release()
  await expect(loading).toBeHidden()
  await expect(page.getByText('No notes in this tab yet.')).toBeVisible()
})

test('offers a new note in an empty tab', async ({ page }) => {
  await openNotes(page)
  await expect(page.getByText('No notes in this tab yet.', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Write a note', exact: true }).click()
  await expect(page.getByRole('dialog', { name: 'New note' })).toBeVisible()
})

test('keeps the notes tools inside the window on narrow and wide screens', async ({ page }) => {
  const newNote = page.getByRole('button', { name: 'New note', exact: true })
  for (const width of [390, 641, 720, 880, 1280]) {
    await page.setViewportSize({ width, height: 800 })
    const box = await newNote.boundingBox()
    expect((box?.x ?? Infinity) + (box?.width ?? 0), `at ${width}px`).toBeLessThanOrEqual(width)
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `at ${width}px`).toBe(
      width,
    )
  }
})

test('closes only the open list of the Tab select on Escape, then the note', async ({ page }) => {
  test.skip(!(await stylesSelectLists(page)), 'This browser shows the system list.')
  await createTab(page, 'Ideas')
  await createNote(page, 'Plan', 'Steps')
  await page.getByRole('button', { name: /^Plan/ }).click()
  const dialog = page.getByRole('dialog', { name: 'Plan' })
  const tab = dialog.getByLabel('Tab', { exact: true })
  const option = tab.getByRole('option', { name: 'General', exact: true })
  await tab.click()
  await expect(option).toBeVisible()

  await page.keyboard.press('Escape')
  await expect(option).toBeHidden()
  await expect(dialog).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
})

test('adds, edits, and deletes a task note in a dialog', async ({ page, stored }) => {
  await page.getByRole('link', { name: 'Tasks', exact: true }).click()
  await page.getByLabel('New Todo', { exact: true }).fill('Buy milk')
  await page.getByRole('button', { name: 'Add Todo', exact: true }).click()
  // Opened from the keyboard, the dialog returns focus to its button when it closes. A click
  // does not focus a button in Safari, which then has no button to return focus to.
  const addNoteButton = page.getByRole('button', { name: 'Add note to Buy milk', exact: true })
  await addNoteButton.focus()
  await page.keyboard.press('Enter')

  const dialog = page.getByRole('dialog', { name: 'Buy milk' })
  await expect(dialog).toBeVisible()
  await dialog.getByRole('textbox', { name: 'Note' }).fill('Two liters,\nlactose free')
  await dialog.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(dialog).toBeHidden()
  const noteButton = page.getByRole('button', { name: 'Note for Buy milk', exact: true })
  await expect(noteButton).toBeFocused()
  expect((await stored.todos())[0]?.note).toBe('Two liters,\nlactose free')

  await page.reload()
  await noteButton.click()
  await expect(dialog.getByRole('textbox', { name: 'Note' })).toHaveValue(
    'Two liters,\nlactose free',
  )
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()

  await noteButton.click()
  await dialog.getByRole('button', { name: 'Delete note', exact: true }).click()
  await expect(dialog).toBeHidden()
  expect((await stored.todos())[0]?.note).toBeNull()

  // The button of an empty note shows on hover or keyboard focus, not after the mouse left,
  // even where the closed dialog gave it focus back.
  await page.mouse.move(0, 0)
  await expect(addNoteButton).toHaveCSS('opacity', '0')
})

test('shows the hidden buttons of a task on keyboard focus', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'By default Safari moves Tab between fields, not buttons.')
  await page.getByRole('link', { name: 'Tasks', exact: true }).click()
  await page.getByLabel('New Todo', { exact: true }).fill('Buy milk')
  await page.getByRole('button', { name: 'Add Todo', exact: true }).click()
  const addNoteButton = page.getByRole('button', { name: 'Add note to Buy milk', exact: true })
  const actions = page.getByRole('button', { name: 'Actions for Buy milk', exact: true })
  await page.mouse.move(0, 0)
  await expect(addNoteButton).toHaveCSS('opacity', '0')
  await expect(actions).toHaveCSS('opacity', '0')

  await page.getByRole('checkbox', { name: 'Buy milk', exact: true }).focus()
  await page.keyboard.press('Tab')
  await expect(addNoteButton).toBeFocused()
  await expect(addNoteButton).toHaveCSS('opacity', '1')
  await expect(actions).toHaveCSS('opacity', '1')
})

function noteRow(page: Page, title: string) {
  return page.getByRole('list', { name: 'Notes' }).getByRole('listitem').filter({ hasText: title })
}

// Drags a note by its handle and drops it on the middle of the upper edge of another note,
// so that it comes before that note in the list and in the cards. The note is scrolled to
// the middle of the window first: near an edge, dragging scrolls the page.
async function dragNoteAbove(page: Page, title: string, targetTitle: string) {
  await noteRow(page, title).evaluate((row) => row.scrollIntoView({ block: 'center' }))
  const handle = await noteRow(page, title).getByTitle('Drag to reorder').boundingBox()
  const target = await noteRow(page, targetTitle).boundingBox()
  if (!handle || !target) throw new Error('Expected visible notes to drag')
  await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2)
  await page.mouse.down()
  await page.mouse.move(target.x + target.width / 2, target.y + 4, { steps: 8 })
  await page.mouse.up()
}

async function visibleBox(locator: Locator) {
  const box = await locator.boundingBox()
  if (!box) throw new Error('Expected a visible element')
  return box
}

async function createNotes(page: Page, titles: string[]) {
  for (const title of titles) await createNote(page, title, '')
}

async function chooseView(page: Page, view: 'List' | 'Cards') {
  const button = page.getByRole('button', { name: view, exact: true })
  await button.click()
  await expect(button).toHaveAttribute('aria-pressed', 'true')
}

// The note scenarios run in both views of a tab: the list and the cards.
for (const view of ['List', 'Cards'] as const) {
  test.describe(`${view} view`, () => {
    test.beforeEach(async ({ page }) => {
      await chooseView(page, view)
    })

    test('keeps existing notes in General and isolates notes by tab', async ({ page, stored }) => {
      await stored.addNoteWithoutTab('Written before tabs existed')
      await openNotes(page)
      await refresh(page)

      await expect(page.getByRole('tab', { name: 'General', exact: true })).toHaveAttribute(
        'aria-selected',
        'true',
      )
      const legacyNote = page.getByRole('button', { name: /^Untitled note/ })
      await legacyNote.click()
      const legacyDialog = page.getByRole('dialog', { name: 'Untitled note' })
      await expect(legacyDialog.getByLabel('Content', { exact: true })).toHaveValue(
        'Written before tabs existed',
      )
      await page.keyboard.press('Escape')
      await expect(legacyDialog).toBeHidden()
      await expect(legacyNote).toBeFocused()

      await createTab(page, 'Ideas')
      await expect(page.getByText('No notes in this tab yet.')).toBeVisible()
      await createNote(page, 'Weekend plan', 'Hike\nCinema')
      const savedNote = (await stored.notes()).find((note) => note.title === 'Weekend plan')
      expect(savedNote?.tabId).toBe((await stored.noteTabs())[0]?.id)

      const noteButton = page.getByRole('button', { name: /^Weekend plan/ })
      await noteButton.click()
      const dialog = page.getByRole('dialog', { name: 'Weekend plan' })
      await expect(dialog.getByLabel('Title', { exact: true })).toHaveValue('Weekend plan')
      await expect(dialog.getByLabel('Content', { exact: true })).toHaveValue('Hike\nCinema')
      const expectedDate = await page.evaluate(
        (createdAt) =>
          new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(createdAt)),
        savedNote?.createdAt ?? '',
      )
      await expect(dialog.locator('time')).toHaveText(expectedDate)
      await dialog.getByRole('button', { name: 'Cancel', exact: true }).click()
      await expect(noteButton).toBeFocused()

      await page.getByRole('tab', { name: 'General', exact: true }).click()
      await expect(legacyNote).toBeVisible()
      await expect(noteButton).toHaveCount(0)
      await page.getByRole('tab', { name: 'Ideas', exact: true }).click()
      await expect(noteButton).toBeVisible()
      await expect(legacyNote).toHaveCount(0)

      await page.reload()
      await page.getByRole('tab', { name: 'Ideas', exact: true }).click()
      await expect(page.getByRole('list', { name: 'Notes' }).getByRole('listitem')).toHaveCount(1)
      await expect(noteButton).toBeVisible()
    })

    test('turns the note previews off and keeps that choice apart from the view', async ({
      page,
    }) => {
      await createNote(page, 'Weekend plan', 'Hike and cinema')
      const note = noteRow(page, 'Weekend plan')
      const previews = page.getByRole('button', { name: 'Previews', exact: true })
      await expect(note).toContainText('Hike and cinema')
      await expect(previews).toHaveAttribute('aria-pressed', 'true')

      await previews.click()
      await expect(previews).toHaveAttribute('aria-pressed', 'false')
      await expect(note).toContainText('Weekend plan')
      await expect(note).not.toContainText('Hike and cinema')

      await page.reload()
      await expect(previews).toHaveAttribute('aria-pressed', 'false')
      await expect(note).not.toContainText('Hike and cinema')
      await expect(page.getByRole('button', { name: view, exact: true })).toHaveAttribute(
        'aria-pressed',
        'true',
      )
      await previews.click()
      await expect(note).toContainText('Hike and cinema')
    })

    test('edits a note in the dialog, guards unsaved changes, and deletes it', async ({
      page,
      stored,
    }) => {
      await openNotes(page)
      await createNote(page, 'Draft', 'First version')
      const noteButton = page.getByRole('button', { name: /^Draft/ })
      await noteButton.click()
      const dialog = page.getByRole('dialog', { name: 'Draft' })
      const content = dialog.getByLabel('Content', { exact: true })

      await content.fill('Unsaved version')
      page.once('dialog', (prompt) => void prompt.dismiss())
      await page.keyboard.press('Escape')
      await expect(dialog).toBeVisible()
      await expect(content).toHaveValue('Unsaved version')
      page.once('dialog', (prompt) => void prompt.accept())
      await dialog.getByRole('button', { name: 'Cancel', exact: true }).click()
      await expect(dialog).toBeHidden()
      expect((await stored.notes())[0]?.content).toBe('First version')

      await noteButton.click()
      await expect(content).toHaveValue('First version')
      await dialog.getByLabel('Title', { exact: true }).fill('Final')
      await content.fill('Second version')
      await content.press('ControlOrMeta+s')
      await expect(page.getByRole('dialog')).toBeHidden()
      expect((await stored.notes())[0]).toMatchObject({ title: 'Final', content: 'Second version' })

      const finalButton = page.getByRole('button', { name: /^Final/ })
      await expect(finalButton).toBeFocused()
      await finalButton.click()
      page.once('dialog', (prompt) => void prompt.accept())
      await page.getByRole('button', { name: 'Delete note', exact: true }).click()
      await expect(page.getByRole('dialog')).toBeHidden()
      await expect(finalButton).toHaveCount(0)
      await expect(page.getByRole('button', { name: 'New note', exact: true })).toBeFocused()
      expect(await stored.notes()).toHaveLength(0)
    })

    test('renames a tab and moves its notes to General when it is deleted', async ({
      page,
      stored,
    }) => {
      await openNotes(page)
      await createTab(page, 'Ideas')
      await createNote(page, 'Idea one', 'Details')

      await page.getByRole('tab', { name: 'Ideas', exact: true }).hover()
      await page.getByRole('button', { name: 'Manage tab Ideas', exact: true }).click()
      await page.getByRole('button', { name: 'Edit tab', exact: true }).click()
      await page.getByLabel('Tab name', { exact: true }).fill('General')
      await expect(page.getByRole('status')).toHaveText('A tab with this name already exists.')
      await page.getByLabel('Tab name', { exact: true }).fill('Plans')
      await page.getByRole('button', { name: 'Save tab', exact: true }).click()
      await expect(page.getByRole('tab', { name: 'Plans', exact: true })).toHaveAttribute(
        'aria-selected',
        'true',
      )
      expect((await stored.noteTabs())[0]?.name).toBe('Plans')

      await page.getByRole('button', { name: 'Delete tab', exact: true }).click()
      await expect(page.getByText('Delete “Plans”? Its notes will move to General.')).toBeVisible()
      await page.getByRole('button', { name: 'Confirm delete tab', exact: true }).click()
      await expect(page.getByRole('tab', { name: 'Plans' })).toHaveCount(0)
      await expect(page.getByRole('tab', { name: 'General', exact: true })).toHaveAttribute(
        'aria-selected',
        'true',
      )
      await expect(page.getByRole('button', { name: /^Idea one/ })).toBeVisible()
      expect(await stored.noteTabs()).toHaveLength(0)
      expect((await stored.notes())[0]?.tabId).toBeNull()

      await page.getByRole('link', { name: 'Tasks', exact: true }).click()
      await expect(page.getByLabel('New Todo', { exact: true })).toBeVisible()
    })

    test('moves a note between tabs from the edit dialog only', async ({ page, stored }) => {
      await openNotes(page)
      await createTab(page, 'Ideas')
      await page.getByRole('tab', { name: 'General', exact: true }).click()

      await page.getByRole('button', { name: 'New note', exact: true }).click()
      await expect(
        page.getByRole('dialog', { name: 'New note' }).getByLabel('Tab', { exact: true }),
      ).toHaveCount(0)
      await page.keyboard.press('Escape')
      await createNote(page, 'Move me', 'Somewhere else')

      const noteButton = page.getByRole('button', { name: /^Move me/ })
      await noteButton.click()
      const dialog = page.getByRole('dialog', { name: 'Move me' })
      const tabSelect = dialog.getByLabel('Tab', { exact: true })
      await expect(tabSelect.locator('option:checked')).toHaveText('General')
      await tabSelect.selectOption({ label: 'Ideas' })
      await dialog.getByRole('button', { name: 'Save', exact: true }).click()
      await expect(dialog).toBeHidden()
      await expect(noteButton).toHaveCount(0)
      await expect(page.getByRole('button', { name: 'New note', exact: true })).toBeFocused()
      expect((await stored.notes())[0]?.tabId).toBe((await stored.noteTabs())[0]?.id)

      await page.getByRole('tab', { name: 'Ideas', exact: true }).click()
      await noteButton.click()
      await expect(tabSelect.locator('option:checked')).toHaveText('Ideas')
      await tabSelect.selectOption({ label: 'General' })
      await dialog.getByRole('button', { name: 'Save', exact: true }).click()
      await expect(noteButton).toHaveCount(0)
      await page.getByRole('tab', { name: 'General', exact: true }).click()
      await expect(noteButton).toBeVisible()
      expect((await stored.notes())[0]?.tabId).toBeNull()
    })

    test('reorders the notes of a tab by dragging and keeps the order', async ({ page }) => {
      await openNotes(page)
      await createNote(page, 'General note', '')
      await createTab(page, 'Ideas')
      await createNotes(page, ['Alpha', 'Beta', 'Gamma'])
      const items = page.getByRole('list', { name: 'Notes' }).getByRole('listitem')
      await expect(items).toContainText(['Gamma', 'Beta', 'Alpha'])

      await dragNoteAbove(page, 'Alpha', 'Gamma')
      await expect(items).toContainText(['Alpha', 'Gamma', 'Beta'])
      await createNote(page, 'Delta', '')
      await expect(items).toContainText(['Delta', 'Alpha', 'Gamma', 'Beta'])

      await page.reload()
      // The view is remembered on the device.
      await expect(page.getByRole('button', { name: view, exact: true })).toHaveAttribute(
        'aria-pressed',
        'true',
      )
      await page.getByRole('tab', { name: 'Ideas', exact: true }).click()
      await expect(items).toHaveCount(4)
      await expect(items).toContainText(['Delta', 'Alpha', 'Gamma', 'Beta'])
      await page.getByRole('button', { name: /^Alpha/ }).click()
      await expect(page.getByRole('dialog', { name: 'Alpha' })).toBeVisible()
      await page.keyboard.press('Escape')
      await page.getByRole('tab', { name: 'General', exact: true }).click()
      await expect(items).toHaveCount(1)
      await expect(items).toContainText(['General note'])
    })

    // @mock-only: simulates a failed save in the mock API.
    test('moves notes with buttons shown only on focus and reverts a failed move @mock-only', async ({
      page,
      cloud,
    }) => {
      await openNotes(page)
      await createNotes(page, ['Alpha', 'Beta', 'Gamma'])
      const items = page.getByRole('list', { name: 'Notes' }).getByRole('listitem')

      const moveDown = page.getByRole('button', { name: 'Move down: Gamma', exact: true })
      // The buttons sit in a visually hidden box until one of them has focus.
      const moveButtons = moveDown.locator('..')
      expect((await moveButtons.boundingBox())?.width).toBeLessThanOrEqual(1)
      await moveDown.focus()
      expect((await moveButtons.boundingBox())?.width).toBeGreaterThan(20)
      await page.keyboard.press('Enter')
      await expect(items).toContainText(['Beta', 'Gamma', 'Alpha'])
      await expect(moveDown).toBeFocused()
      await expect(page.getByText('Moved Gamma to position 2 of 3.')).toBeAttached()
      await expect(
        page.getByRole('button', { name: 'Move up: Beta', exact: true }),
      ).toHaveAttribute('aria-disabled', 'true')

      cloud.failWrites = true
      await dragNoteAbove(page, 'Alpha', 'Beta')
      await expect(page.getByRole('alert')).toHaveText('Simulated save failure')
      await expect(items).toContainText(['Beta', 'Gamma', 'Alpha'])
      cloud.failWrites = false
      await page.reload()
      await expect(items).toContainText(['Beta', 'Gamma', 'Alpha'])
    })

    test('scrolls the page while a note is held at the window edge', async ({ page }) => {
      await page.setViewportSize({ width: 900, height: 500 })
      await openNotes(page)
      const titles = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight']
      await createNotes(page, titles)
      const items = page.getByRole('list', { name: 'Notes' }).getByRole('listitem')
      const handle = noteRow(page, 'Eight').getByTitle('Drag to reorder')
      await handle.scrollIntoViewIfNeeded()
      const box = await visibleBox(handle)
      const atPageEnd = () =>
        page.evaluate(
          () =>
            Math.ceil(window.scrollY + window.innerHeight) >= document.documentElement.scrollHeight,
        )
      expect(await atPageEnd()).toBe(false)

      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
      await page.mouse.down()
      await page.mouse.move(box.x + box.width / 2, 495, { steps: 5 })
      await expect.poll(atPageEnd).toBe(true)
      await page.mouse.up()
      await expect(items).toContainText([...titles.slice(0, 7).reverse(), 'Eight'])
    })
  })
}
