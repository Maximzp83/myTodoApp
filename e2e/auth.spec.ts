import { test, expect, login, registerAccount } from './fixtures/api.js'
import { openTaskActions } from './fixtures/tasks.js'
import { openAccountMenu, refresh, signOut } from './fixtures/account.js'

test('shares data between separate browsers and isolates another account', async ({
  page,
  browser,
  request,
}) => {
  await page.goto('/tasks')
  await login(page)
  await page.getByLabel('New Todo').fill('Task from first computer')
  await page.getByRole('button', { name: 'Add Todo' }).click()
  await expect(page.getByRole('checkbox', { name: 'Task from first computer' })).toBeVisible()

  const secondContext = await browser.newContext()
  try {
    const secondPage = await secondContext.newPage()
    await secondPage.goto(page.url())
    await login(secondPage)
    await expect(
      secondPage.getByRole('checkbox', { name: 'Task from first computer' }),
    ).toBeVisible()
    await secondPage.getByLabel('New Todo').fill('Task from second computer')
    await secondPage.getByRole('button', { name: 'Add Todo' }).click()
    await expect(
      secondPage.getByRole('checkbox', { name: 'Task from second computer' }),
    ).toBeVisible()
    await refresh(page)
    await expect(page.getByRole('checkbox', { name: 'Task from second computer' })).toBeVisible()

    const otherEmail = await registerAccount(request)
    await signOut(secondPage)
    await login(secondPage, otherEmail)
    await expect(secondPage.getByRole('checkbox')).toHaveCount(0)
    await secondPage.getByLabel('New Todo').fill('Other account task')
    await secondPage.getByRole('button', { name: 'Add Todo' }).click()
    await expect(secondPage.getByRole('checkbox', { name: 'Other account task' })).toBeVisible()
    await refresh(page)
    await expect(page.getByRole('checkbox', { name: 'Other account task' })).toHaveCount(0)
  } finally {
    await secondContext.close()
  }
})

test('keeps drafts and confirmed data after a failed write', async ({ page, faults }) => {
  await page.goto('/tasks')
  await login(page)
  faults.failWrites = true
  await page.getByLabel('New Todo').fill('Keep my draft')
  await page.getByRole('button', { name: 'Add Todo' }).click()
  await expect(page.getByRole('alert')).toHaveText(
    'Something went wrong on the server. Please try again.',
  )
  await expect(page.getByLabel('New Todo')).toHaveValue('Keep my draft')
  await expect(page.getByRole('checkbox')).toHaveCount(0)
  faults.failWrites = false
  await page.getByRole('button', { name: 'Add Todo' }).click()
  await expect(page.getByRole('checkbox', { name: 'Keep my draft' })).toBeVisible()
  faults.failWrites = true
  await page.getByRole('checkbox', { name: 'Keep my draft' }).click()
  await expect(page.getByRole('alert')).toHaveText(
    'Something went wrong on the server. Please try again.',
  )
  await expect(page.getByRole('checkbox', { name: 'Keep my draft' })).not.toBeChecked()
})

test('toggles immediately without locking the workspace and rolls back failed toggles', async ({
  page,
  faults,
}) => {
  await page.goto('/tasks')
  await login(page)
  await page.getByLabel('New Todo').fill('First task')
  await page.getByRole('button', { name: 'Add Todo', exact: true }).click()
  const first = page.getByRole('checkbox', { name: 'First task', exact: true })
  await expect(first).toBeVisible()
  await page.getByLabel('New Todo').fill('Second task')
  await page.getByRole('button', { name: 'Add Todo', exact: true }).click()
  const second = page.getByRole('checkbox', { name: 'Second task', exact: true })
  await expect(second).toBeVisible()
  const releaseFirst = await faults.holdTodoToggle('First task')
  try {
    await first.click()
    await expect(first).toBeChecked()
    await expect(first).toBeDisabled()
    await expect(second).toBeEnabled()
    await expect(page.getByLabel('New Todo')).toBeEnabled()
    await expect(page.getByRole('button', { name: 'New category', exact: true })).toBeEnabled()
    await openTaskActions(page, 'First task')
    await expect(page.getByLabel('Category for First task')).toBeEnabled()
    await expect(page.getByRole('button', { name: 'Delete First task', exact: true })).toBeEnabled()
    await page.keyboard.press('Escape')
    await openAccountMenu(page)
    await expect(page.getByRole('button', { name: 'Refresh', exact: true })).toBeEnabled()
    await page.keyboard.press('Escape')
    await second.click()
    await expect(second).toBeChecked()
    await expect(second).toBeEnabled()
    await expect(first).toBeDisabled()
    await page.getByLabel('New Todo').fill('Draft during toggle')
    await expect(page.getByLabel('New Todo')).toHaveValue('Draft during toggle')
  } finally {
    releaseFirst()
  }
  await expect(first).toBeEnabled()
  await expect(first).toBeChecked()

  const releaseSecond = await faults.holdTodoToggle('Second task')
  faults.failWrites = true
  try {
    await second.click()
    await expect(second).not.toBeChecked()
    await expect(second).toBeDisabled()
    await expect(first).toBeEnabled()
    await expect(page.getByLabel('New Todo')).toBeEnabled()
  } finally {
    releaseSecond()
  }
  await expect(page.getByRole('alert')).toHaveText(
    'Something went wrong on the server. Please try again.',
  )
  await expect(second).toBeChecked()
  await expect(second).toBeEnabled()
  await expect(first).toBeChecked()
  await expect(page.getByLabel('New Todo')).toHaveValue('Draft during toggle')
})
