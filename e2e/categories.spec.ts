import type { Locator, Page } from '@playwright/test'
import { test, expect, login } from './fixtures/cloud.js'
import { filterByPriority, openTaskActions } from './fixtures/tasks.js'
import { stylesSelectLists } from './fixtures/selects.js'
import { refresh } from './fixtures/account.js'

async function createCategory(page: Page, name: string) {
  await page.getByRole('button', { name: 'New category', exact: true }).click()
  await page.getByLabel('New category', { exact: true }).fill(name)
  await page.getByRole('button', { name: 'Create category', exact: true }).click()
  await expect(page.getByRole('tab', { name, exact: true })).toHaveAttribute(
    'aria-selected',
    'true',
  )
}

// On a phone, quick add opens in a sheet from the round + button.
async function addTodo(page: Page, title: string) {
  const newTask = page.getByRole('button', { name: 'New task', exact: true })
  if (await newTask.isVisible()) await newTask.click()
  await page.getByLabel('New Todo', { exact: true }).fill(title)
  await page.getByRole('button', { name: 'Add Todo', exact: true }).click()
  await expect(page.getByRole('checkbox', { name: title, exact: true })).toBeVisible()
}

async function openCategoryActions(page: Page, name: string) {
  await page.getByRole('tab', { name, exact: true }).hover()
  await page.getByRole('button', { name: `Manage category ${name}`, exact: true }).click()
}

// The contrast ratio of two CSS colors in rgb() form, as WCAG defines it.
function contrast(first: string, second: string) {
  const luminance = (color: string) => {
    const [r = 0, g = 0, b = 0] = (color.match(/[\d.]+/g) ?? []).slice(0, 3).map((channel) => {
      const value = Number(channel) / 255
      return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const [lighter = 0, darker = 0] = [luminance(first), luminance(second)].sort((a, b) => b - a)
  return (lighter + 0.05) / (darker + 0.05)
}

function cssColor(locator: Locator, property: 'color' | 'backgroundColor') {
  return locator.evaluate((element, name) => getComputedStyle(element)[name], property)
}

test.beforeEach(async ({ page }) => {
  await page.goto('/tasks')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await login(page)
})

test('creates category tabs, assigns and moves tasks, and persists them', async ({
  page,
}, testInfo) => {
  await addTodo(page, 'Existing uncategorized task')
  await createCategory(page, 'Work')
  // On a category tab, quick add puts the task in that category without asking.
  await expect(page.getByLabel('Category', { exact: true })).toHaveCount(0)
  await page.getByLabel('Priority', { exact: true }).selectOption({ label: 'High' })
  await addTodo(page, 'Work task')
  await expect(page.getByRole('checkbox', { name: 'Work task', exact: true })).toBeVisible()
  await expect(page.getByRole('checkbox', { name: 'Existing uncategorized task' })).toHaveCount(0)

  await createCategory(page, 'Personal')
  await addTodo(page, 'Personal task')
  await expect(page.getByRole('checkbox', { name: 'Work task', exact: true })).toHaveCount(0)

  await page.getByRole('tab', { name: 'Uncategorized', exact: true }).click()
  await expect(page.getByRole('checkbox', { name: 'Existing uncategorized task' })).toBeVisible()
  await openTaskActions(page, 'Existing uncategorized task')
  await page.getByLabel('Category for Existing uncategorized task').selectOption({ label: 'Work' })
  await expect(page.getByRole('checkbox', { name: 'Existing uncategorized task' })).toHaveCount(0)

  await page.getByRole('tab', { name: 'Work', exact: true }).click()
  await expect(page.getByText('2 items left', { exact: true })).toBeVisible()
  await expect(page.getByRole('checkbox', { name: 'Existing uncategorized task' })).toBeVisible()
  await filterByPriority(page, 'High')
  await expect(page.getByRole('checkbox', { name: 'Work task', exact: true })).toBeVisible()
  await expect(page.getByRole('checkbox', { name: 'Existing uncategorized task' })).toHaveCount(0)

  await page.reload()
  await page.getByRole('tab', { name: 'Work', exact: true }).click()
  await expect(page.getByRole('checkbox', { name: 'Work task', exact: true })).toBeVisible()
  await expect(page.getByRole('checkbox', { name: 'Existing uncategorized task' })).toBeVisible()
  await expect(page.getByRole('checkbox', { name: 'Personal task', exact: true })).toHaveCount(0)

  await openTaskActions(page, 'Work task')
  await page.getByLabel('Category for Work task').selectOption({ label: 'Uncategorized' })
  await page.getByRole('tab', { name: 'Uncategorized', exact: true }).click()
  await expect(page.getByRole('checkbox', { name: 'Work task', exact: true })).toBeVisible()

  await page.getByRole('button', { name: 'New category', exact: true }).click()
  await page.getByLabel('New category').fill('  wOrK  ')
  await expect(page.getByRole('status')).toHaveText('A category with this name already exists.')
  await expect(page.getByRole('button', { name: 'Create category' })).toBeDisabled()
  await expect(page.getByRole('tab', { name: 'Work', exact: true })).toHaveCount(1)
  await page.getByLabel('New category').clear()

  await page.getByRole('tab', { name: 'All tasks', exact: true }).click()
  await page.screenshot({
    path: testInfo.outputPath('categories-desktop-light.png'),
    animations: 'disabled',
    fullPage: true,
  })
  await page.getByRole('button', { name: 'Enable dark theme' }).click()
  await page.screenshot({
    path: testInfo.outputPath('categories-desktop-dark.png'),
    animations: 'disabled',
    fullPage: true,
  })
})

test('clears completed tasks only in the selected category', async ({ page }) => {
  await createCategory(page, 'Work')
  await addTodo(page, 'Completed work task')
  await page.getByRole('checkbox', { name: 'Completed work task' }).click()
  await addTodo(page, 'Active work task')

  await createCategory(page, 'Personal')
  await addTodo(page, 'Completed personal task')
  await page.getByRole('checkbox', { name: 'Completed personal task' }).click()

  await page.getByRole('tab', { name: 'Work', exact: true }).click()
  await expect(page.getByText('1 item left', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Clear completed', exact: true }).click()
  await expect(page.getByRole('checkbox', { name: 'Completed work task' })).toHaveCount(0)
  await expect(page.getByRole('checkbox', { name: 'Active work task' })).toBeVisible()

  await page.reload()
  await page.getByRole('tab', { name: 'Personal', exact: true }).click()
  await expect(page.getByRole('checkbox', { name: 'Completed personal task' })).toBeChecked()
})

test('renames and deletes a category while preserving its tasks', async ({ page }, testInfo) => {
  await createCategory(page, 'Work')
  await page.getByLabel('Priority', { exact: true }).selectOption({ label: 'Critical' })
  await addTodo(page, 'Finished work task')
  await page.getByRole('checkbox', { name: 'Finished work task' }).click()
  await expect(page.getByRole('checkbox', { name: 'Finished work task' })).toBeChecked()
  await addTodo(page, 'Active work task')
  await createCategory(page, 'Personal')
  await addTodo(page, 'Personal task')
  await page.getByRole('tab', { name: 'Work', exact: true }).click()

  await openCategoryActions(page, 'Work')
  await page.getByRole('button', { name: 'Edit category', exact: true }).click()
  const categoryName = page.getByLabel('Category name', { exact: true })
  await expect(categoryName).toBeFocused()
  await expect(categoryName).toHaveValue('Work')
  await expect(page.getByRole('button', { name: 'Save category' })).toBeDisabled()
  await categoryName.fill('  pErSoNaL  ')
  await expect(page.getByRole('status')).toHaveText('A category with this name already exists.')
  await expect(page.getByRole('button', { name: 'Save category' })).toBeDisabled()
  await page.getByRole('button', { name: 'Cancel', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Edit category' })).toBeFocused()
  await expect(page.getByRole('tab', { name: 'Work', exact: true })).toHaveAttribute(
    'aria-selected',
    'true',
  )

  await page.getByRole('button', { name: 'Edit category', exact: true }).click()
  await categoryName.fill('  Projects  ')
  await page.getByRole('button', { name: 'Save category', exact: true }).click()
  await expect(page.getByRole('tab', { name: 'Projects', exact: true })).toHaveAttribute(
    'aria-selected',
    'true',
  )
  await expect(page.getByRole('button', { name: 'Edit category' })).toBeFocused()
  await expect(page.getByRole('checkbox', { name: 'Finished work task' })).toBeChecked()
  await page.reload()
  await page.getByRole('tab', { name: 'Projects', exact: true }).click()
  await expect(page.getByRole('checkbox', { name: 'Active work task' })).toBeVisible()
  await openTaskActions(page, 'Finished work task')
  await expect(page.getByLabel('Category for Finished work task')).toHaveValue(/.+/)
  await page.keyboard.press('Escape')

  await openCategoryActions(page, 'Projects')
  await page.getByRole('button', { name: 'Delete category', exact: true }).click()
  await expect(
    page.getByText('Delete “Projects”? Its tasks will be kept in Uncategorized.', { exact: true }),
  ).toBeVisible()
  await expect(page.getByRole('button', { name: 'Cancel', exact: true })).toBeFocused()
  await page.getByRole('button', { name: 'Cancel', exact: true }).press('Escape')
  await expect(page.getByRole('button', { name: 'Delete category', exact: true })).toBeFocused()
  await expect(page.getByRole('tab', { name: 'Projects', exact: true })).toBeVisible()

  await page.getByRole('button', { name: 'Active', exact: true }).click()
  await page.getByRole('button', { name: 'Delete category', exact: true }).click()
  await page.setViewportSize({ width: 320, height: 812 })
  await page.getByRole('button', { name: 'Enable dark theme' }).click()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  )
  await page.screenshot({
    path: testInfo.outputPath('category-delete-mobile-dark.png'),
    fullPage: true,
    animations: 'disabled',
  })
  await page.getByRole('button', { name: 'Confirm delete category', exact: true }).click()
  await expect(page.getByRole('tab', { name: 'Projects', exact: true })).toHaveCount(0)
  await expect(page.getByRole('tab', { name: 'Uncategorized', exact: true })).toHaveAttribute(
    'aria-selected',
    'true',
  )
  await expect(page.getByRole('tabpanel')).toBeFocused()
  await expect(page.getByRole('checkbox', { name: 'Finished work task' })).toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'Active work task' })).toBeVisible()
  await expect(
    page
      .getByRole('listitem')
      .filter({ hasText: 'Finished work task' })
      .getByText('Critical', { exact: true }),
  ).toBeVisible()
  await openTaskActions(page, 'Finished work task')
  await expect(page.getByLabel('Category for Finished work task')).toHaveValue('')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Edit category' })).toHaveCount(0)
  await expect(page.getByRole('checkbox', { name: 'Personal task' })).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('tab', { name: 'Projects', exact: true })).toHaveCount(0)
  await page.getByRole('tab', { name: 'Uncategorized', exact: true }).click()
  await expect(page.getByRole('checkbox', { name: 'Finished work task' })).toBeChecked()
  await page.getByRole('tab', { name: 'Personal', exact: true }).click()
  await expect(page.getByRole('checkbox', { name: 'Personal task' })).toBeVisible()
})

// @mock-only: simulates failed saves in the mock API.
test('keeps rename drafts and category tasks after failed saves @mock-only', async ({
  page,
  cloud,
}, testInfo) => {
  await createCategory(page, 'Work')
  await addTodo(page, 'Keep this task')
  await openCategoryActions(page, 'Work')
  await page.getByRole('button', { name: 'Edit category', exact: true }).click()
  cloud.failWrites = true
  await page.getByLabel('Category name', { exact: true }).fill('Projects')
  await page.getByRole('button', { name: 'Save category', exact: true }).click()
  await expect(page.getByRole('alert')).toHaveText('Simulated save failure')
  await expect(page.getByLabel('Category name', { exact: true })).toHaveValue('Projects')
  await expect(page.getByRole('tab', { name: 'Work', exact: true })).toHaveAttribute(
    'aria-selected',
    'true',
  )
  await expect(page.getByRole('checkbox', { name: 'Keep this task' })).toBeVisible()
  await page.setViewportSize({ width: 375, height: 812 })
  await page.screenshot({
    path: testInfo.outputPath('category-edit-mobile-light.png'),
    fullPage: true,
    animations: 'disabled',
  })
  cloud.failWrites = false
  await page.getByRole('button', { name: 'Save category', exact: true }).click()
  await expect(page.getByRole('tab', { name: 'Projects', exact: true })).toHaveAttribute(
    'aria-selected',
    'true',
  )
  await page.getByRole('button', { name: 'Delete category', exact: true }).click()
  cloud.failWrites = true
  await page.getByRole('button', { name: 'Confirm delete category', exact: true }).click()
  await expect(page.getByRole('alert')).toHaveText('Simulated save failure')
  await expect(page.getByRole('button', { name: 'Confirm delete category' })).toBeEnabled()
  await expect(page.getByRole('tab', { name: 'Projects', exact: true })).toHaveAttribute(
    'aria-selected',
    'true',
  )
  await expect(page.getByRole('checkbox', { name: 'Keep this task' })).toBeVisible()
  await page.getByRole('button', { name: 'Cancel', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Delete category', exact: true })).toBeVisible()
})

test('refreshes renamed or removed categories from another browser', async ({
  page,
  browser,
  cloud,
}) => {
  await createCategory(page, 'Work')
  await addTodo(page, 'Shared category task')
  const secondContext = await browser.newContext()
  try {
    await cloud.install(secondContext)
    const secondPage = await secondContext.newPage()
    await secondPage.goto(page.url())
    await login(secondPage)
    await secondPage.getByRole('tab', { name: 'Work', exact: true }).click()
    await openCategoryActions(secondPage, 'Work')
    await secondPage.getByRole('button', { name: 'Edit category', exact: true }).click()
    await secondPage.getByLabel('Category name', { exact: true }).fill('Projects')
    await secondPage.getByRole('button', { name: 'Save category', exact: true }).click()
    await expect(secondPage.getByRole('tab', { name: 'Projects', exact: true })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    await refresh(page)
    await expect(page.getByRole('tab', { name: 'Projects', exact: true })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    await expect(page.getByRole('checkbox', { name: 'Shared category task' })).toBeVisible()
    await secondPage.getByRole('button', { name: 'Delete category', exact: true }).click()
    await secondPage.getByRole('button', { name: 'Confirm delete category', exact: true }).click()
    await expect(secondPage.getByRole('tab', { name: 'Projects', exact: true })).toHaveCount(0)
    await refresh(page)
    await expect(page.getByRole('tab', { name: 'Uncategorized', exact: true })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    await expect(page.getByRole('checkbox', { name: 'Shared category task' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Delete category', exact: true })).toHaveCount(0)
  } finally {
    await secondContext.close()
  }
})

// @mock-only: the Laravel API does not import tasks from the version without accounts.
test('keeps legacy tasks available in the uncategorized tab @mock-only', async ({ page }) => {
  await page.evaluate(() => {
    localStorage.setItem(
      'vue-ts-todo.todos.v2',
      JSON.stringify([
        {
          id: 'legacy-task',
          title: 'Task saved before categories',
          completed: true,
          createdAt: '2026-08-14T12:00:00.000Z',
          priorityId: 4,
        },
      ]),
    )
  })
  await page.reload()
  await page.getByRole('button', { name: 'Import browser tasks' }).click()
  await createCategory(page, 'Work')
  await page.getByRole('tab', { name: 'Uncategorized', exact: true }).click()
  await expect(page.getByRole('checkbox', { name: 'Task saved before categories' })).toBeChecked()
  await expect(page.getByRole('listitem').getByText('Critical', { exact: true })).toBeVisible()

  await openTaskActions(page, 'Task saved before categories')
  await page.getByLabel('Category for Task saved before categories').selectOption({ label: 'Work' })
  // The task leaves this tab once the move is saved; a reload before that would cancel it.
  await expect(page.getByRole('checkbox', { name: 'Task saved before categories' })).toBeHidden()
  await page.reload()
  await page.getByRole('tab', { name: 'Work', exact: true }).click()
  await expect(page.getByRole('checkbox', { name: 'Task saved before categories' })).toBeChecked()
})

test('reveals category actions through the hover pencil, keyboard, and touch', async ({
  page,
  browser,
  cloud,
}, testInfo) => {
  await createCategory(page, 'Work')
  await createCategory(page, 'Personal')
  const workTab = page.getByRole('tab', { name: 'Work', exact: true })
  const pencil = page.getByRole('button', { name: 'Manage category Work', exact: true })
  await expect(page.getByRole('button', { name: 'Edit category', exact: true })).toHaveCount(0)
  await expect(pencil).toHaveCSS('opacity', '0')
  await workTab.hover()
  await expect(pencil).toHaveCSS('opacity', '1')
  await expect(page.getByRole('button', { name: 'Edit category', exact: true })).toHaveCount(0)
  await pencil.click()
  await expect(workTab).toHaveAttribute('aria-selected', 'true')
  await expect(pencil).toHaveAttribute('aria-expanded', 'true')
  const edit = page.getByRole('button', { name: 'Edit category', exact: true })
  await expect(edit).toBeFocused()
  await expect(page.getByRole('button', { name: 'Delete category', exact: true })).toBeVisible()
  await page.screenshot({
    path: testInfo.outputPath('category-pencil-desktop-light.png'),
    fullPage: true,
    animations: 'disabled',
  })
  await edit.press('Escape')
  await expect(edit).toHaveCount(0)
  await expect(pencil).toBeFocused()
  await expect(pencil).toHaveAttribute('aria-expanded', 'false')
  await pencil.press('Enter')
  await expect(edit).toBeFocused()
  await pencil.click()
  await expect(edit).toHaveCount(0)
  // Focused by the click, the button still hides once the mouse leaves.
  await expect(pencil).toBeFocused()
  await page.mouse.move(0, 0)
  await expect(pencil).toHaveCSS('opacity', '0')
  await openCategoryActions(page, 'Personal')
  await expect(page.getByRole('tab', { name: 'Personal', exact: true })).toHaveAttribute(
    'aria-selected',
    'true',
  )
  await page.getByRole('tab', { name: 'All tasks', exact: true }).click()
  await expect(edit).toHaveCount(0)
  await expect(
    page.getByRole('button', { name: 'Manage category All tasks', exact: true }),
  ).toHaveCount(0)

  const touchContext = await browser.newContext({
    viewport: { width: 320, height: 812 },
    isMobile: true,
    hasTouch: true,
  })
  try {
    await cloud.install(touchContext)
    const touchPage = await touchContext.newPage()
    await touchPage.goto(page.url())
    await login(touchPage)
    const touchPencil = touchPage.getByRole('button', { name: 'Manage category Work', exact: true })
    await expect(touchPencil).toHaveCSS('opacity', '1')
    await touchPencil.tap()
    await expect(
      touchPage.getByRole('button', { name: 'Edit category', exact: true }),
    ).toBeVisible()
    await expect(
      touchPage.getByRole('button', { name: 'Delete category', exact: true }),
    ).toBeVisible()
    await touchPage.getByRole('button', { name: 'Enable dark theme' }).tap()
    expect(
      await touchPage.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true)
    await touchPage.screenshot({
      path: testInfo.outputPath('category-pencil-mobile-dark.png'),
      fullPage: true,
      animations: 'disabled',
    })
  } finally {
    await touchContext.close()
  }
})

test('keeps the sidebar readable on the sky at the top of the page', async ({ page }) => {
  await createCategory(page, 'Work')
  const selected = page.getByRole('tab', { name: 'Work', exact: true })
  const other = page.getByRole('tab', { name: 'All tasks', exact: true })
  // The top of the sky, where it is darkest in the light theme and lightest in the dark one.
  const sky = () =>
    page.evaluate(() => {
      const probe = document.createElement('div')
      probe.style.color = 'var(--color-sky-top)'
      document.body.append(probe)
      const color = getComputedStyle(probe).color
      probe.remove()
      return color
    })

  expect(contrast(await cssColor(other, 'color'), await sky())).toBeGreaterThanOrEqual(4.5)
  expect(
    contrast(await cssColor(selected, 'color'), await cssColor(selected, 'backgroundColor')),
  ).toBeGreaterThanOrEqual(4.5)
  // A selected tab stands out from the sky as much as WCAG asks of a control's state.
  expect(contrast(await cssColor(selected, 'backgroundColor'), await sky())).toBeGreaterThanOrEqual(
    3,
  )

  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  expect(contrast(await cssColor(other, 'color'), await sky())).toBeGreaterThanOrEqual(4.5)
  expect(
    contrast(await cssColor(selected, 'color'), await cssColor(selected, 'backgroundColor')),
  ).toBeGreaterThanOrEqual(4.5)
})

test('supports keyboard tabs and mobile layouts in both themes', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await createCategory(page, 'Work')
  await addTodo(page, 'Plan the upcoming project and prepare the weekly report')
  await createCategory(page, 'Personal planning and important household projects')
  await addTodo(page, 'Pick up groceries')

  const lastTab = page.getByRole('tab', {
    name: 'Personal planning and important household projects',
    exact: true,
  })
  await lastTab.focus()
  await lastTab.press('ArrowLeft')
  const workTab = page.getByRole('tab', { name: 'Work', exact: true })
  await expect(workTab).toBeFocused()
  await expect(workTab).toHaveAttribute('aria-selected', 'true')
  await expect(
    page.getByRole('checkbox', { name: 'Plan the upcoming project and prepare the weekly report' }),
  ).toBeVisible()

  await workTab.press('Home')
  const allTab = page.getByRole('tab', { name: 'All tasks', exact: true })
  await expect(allTab).toBeFocused()
  await expect(page.getByRole('checkbox')).toHaveCount(2)
  await allTab.press('End')
  await expect(lastTab).toBeFocused()
  await expect(lastTab).toHaveAttribute('aria-selected', 'true')

  await page.getByRole('tab', { name: 'All tasks', exact: true }).click()
  await page.screenshot({
    path: testInfo.outputPath('categories-mobile-light.png'),
    animations: 'disabled',
    fullPage: true,
  })
  await page.getByRole('button', { name: 'Enable dark theme' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.screenshot({
    path: testInfo.outputPath('categories-mobile-dark.png'),
    animations: 'disabled',
    fullPage: true,
  })
  await page.setViewportSize({ width: 320, height: 812 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  )
  await openTaskActions(page, 'Pick up groceries')
  expect(
    await page.getByRole('button', { name: 'Delete Pick up groceries' }).evaluate((button) => {
      const row = button.closest('li')
      return (
        row !== null && button.getBoundingClientRect().right <= row.getBoundingClientRect().right
      )
    }),
  ).toBe(true)
  await page.screenshot({
    path: testInfo.outputPath('categories-small-mobile-dark.png'),
    animations: 'disabled',
    fullPage: true,
  })
})

test('adds a task to the tab it is added in, not to a category chosen on All tasks', async ({
  page,
}) => {
  await createCategory(page, 'Work')
  await page.getByRole('tab', { name: 'All tasks', exact: true }).click()
  await page.getByLabel('Category', { exact: true }).selectOption({ label: 'Work' })
  await page.getByRole('tab', { name: 'Uncategorized', exact: true }).click()
  await addTodo(page, 'Added in Uncategorized')

  await page.getByRole('tab', { name: 'Work', exact: true }).click()
  await expect(page.getByRole('checkbox', { name: 'Added in Uncategorized' })).toHaveCount(0)
})

test('chooses from the styled select lists with the pointer', async ({ page }) => {
  test.skip(!(await stylesSelectLists(page)), 'This browser shows the system list.')
  await createCategory(page, 'Work')
  await page.getByRole('tab', { name: 'All tasks', exact: true }).click()
  const priority = page.getByLabel('Priority', { exact: true })
  await priority.click()
  await priority.getByRole('option', { name: 'High', exact: true }).click()
  await expect(priority).toHaveValue('3')
  await addTodo(page, 'Picked with the pointer')

  // The list of the select in the task menu leaves the menu open until a category is chosen.
  await openTaskActions(page, 'Picked with the pointer')
  const category = page.getByLabel('Category for Picked with the pointer')
  await category.click()
  await category.getByRole('option', { name: 'Work', exact: true }).click()
  await expect(
    page.getByRole('button', { name: 'Actions for Picked with the pointer', exact: true }),
  ).toHaveAttribute('aria-expanded', 'false')
  await page.getByRole('tab', { name: 'Work', exact: true }).click()
  const row = page.getByRole('listitem').filter({ hasText: 'Picked with the pointer' })
  await expect(row.getByText('High', { exact: true })).toBeVisible()
})

test('closes only the open list of a select on Escape, then the task menu', async ({ page }) => {
  test.skip(!(await stylesSelectLists(page)), 'This browser shows the system list.')
  await addTodo(page, 'Escape twice')
  await openTaskActions(page, 'Escape twice')
  const actions = page.getByRole('button', { name: 'Actions for Escape twice', exact: true })
  const category = page.getByLabel('Category for Escape twice')
  const option = category.getByRole('option', { name: 'Uncategorized', exact: true })
  await category.click()
  await expect(option).toBeVisible()

  await page.keyboard.press('Escape')
  await expect(option).toBeHidden()
  await expect(actions).toHaveAttribute('aria-expanded', 'true')
  await page.keyboard.press('Escape')
  await expect(actions).toHaveAttribute('aria-expanded', 'false')
})
