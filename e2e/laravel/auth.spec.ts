import { expect, test, type Page } from '@playwright/test'
import { confirmationPath, newEmail, passwordResetPath } from './mail.js'

const password = 'password123'

async function register(page: Page, email: string) {
  await page.goto('/')
  await page.getByRole('button', { name: 'Register', exact: true }).click()
  await page.getByLabel('Email', { exact: true }).fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Create account', exact: true }).click()
  await expect(page.getByRole('status')).toHaveText(
    'Check your email to confirm your account, then sign in.',
  )
}

async function signIn(page: Page, email: string) {
  await page.getByLabel('Email', { exact: true }).fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Sign in', exact: true }).last().click()
}

function signedInAs(page: Page, email: string) {
  return expect(page.getByText(email, { exact: true })).toBeVisible()
}

function signedOut(page: Page) {
  return expect(page.getByLabel('Email', { exact: true })).toBeVisible()
}

test('registers, confirms the email from the link, and stays signed in', async ({ page }) => {
  const email = newEmail()
  await register(page, email)

  await page.goto(await confirmationPath(email))

  await signedInAs(page, email)
  await expect(page).toHaveURL('/#/')
  await page.reload()
  await signedInAs(page, email)
  await page.getByRole('button', { name: 'Sign out', exact: true }).click()
  await signedOut(page)
  await page.reload()
  await signedOut(page)
  await signIn(page, email)
  await signedInAs(page, email)
})

test('sends a new link instead of signing in before the email is confirmed', async ({ page }) => {
  const email = newEmail()
  await register(page, email)
  await page.getByRole('button', { name: 'Sign in', exact: true }).first().click()

  await signIn(page, email)

  await expect(page.getByRole('alert')).toHaveText(
    `Confirm your email first. We sent a new confirmation link to ${email}.`,
  )
  await page.goto(await confirmationPath(email, 2))
  await signedInAs(page, email)
})

test('explains a confirmation link that is broken or already used', async ({ page }) => {
  const email = newEmail()
  await register(page, email)
  const path = await confirmationPath(email)

  await page.goto(path.replace('signature=', 'signature=0'))
  await expect(page.getByRole('alert')).toHaveText(
    'This confirmation link is invalid or has expired. Sign in to get a new one.',
  )
  await expect(page).toHaveURL('/#/')

  await page.goto(path)
  await signedInAs(page, email)
  await page.getByRole('button', { name: 'Sign out', exact: true }).click()
  await page.goto(path)
  await expect(page.getByRole('status')).toHaveText(
    'Your email is already confirmed. Please sign in.',
  )
  await signedOut(page)
})

test('rejects a wrong password', async ({ page }) => {
  const email = newEmail()
  await register(page, email)
  await page.goto(await confirmationPath(email))
  await page.getByRole('button', { name: 'Sign out', exact: true }).click()

  await page.getByLabel('Email', { exact: true }).fill(email)
  await page.getByLabel('Password', { exact: true }).fill('wrong-password')
  await page.getByRole('button', { name: 'Sign in', exact: true }).last().click()

  await expect(page.getByRole('alert')).toHaveText('These credentials do not match our records.')
  await signedOut(page)
})

test('signs in and out in every open tab at once', async ({ page, context }) => {
  const email = newEmail()
  await register(page, email)
  await page.goto(await confirmationPath(email))
  await signedInAs(page, email)
  const otherTab = await context.newPage()
  await otherTab.goto('/')
  await signedInAs(otherTab, email)

  await otherTab.getByRole('button', { name: 'Sign out', exact: true }).click()

  await signedOut(otherTab)
  await signedOut(page)
  await signIn(otherTab, email)
  await expect(page.getByRole('button', { name: 'Sign out', exact: true })).toBeVisible()
})

test('sets a new password from an emailed link that works once', async ({ page }) => {
  const email = newEmail()
  await register(page, email)
  await page.goto(await confirmationPath(email))
  await signedInAs(page, email)
  await page.getByRole('button', { name: 'Sign out', exact: true }).click()
  await signedOut(page)

  await page.getByRole('button', { name: 'Forgot your password?' }).click()
  await page.getByLabel('Email', { exact: true }).fill(email)
  await page.getByRole('button', { name: 'Send reset link' }).click()
  await expect(page.getByRole('status')).toHaveText(
    'If an account uses this email, we sent it a link to set a new password. The link works for 60 minutes.',
  )

  const resetLink = await passwordResetPath(email, 2)
  await page.goto(resetLink)
  await expect(page.getByRole('heading', { name: 'Set a new password' })).toBeVisible()
  // The token leaves the address as soon as the app has read it.
  await expect(page).toHaveURL('/#/')
  await page.getByLabel('New password', { exact: true }).fill('new-password-1')
  await page.getByRole('button', { name: 'Save password' }).click()
  await signedInAs(page, email)

  await page.getByRole('button', { name: 'Sign out', exact: true }).click()
  await signIn(page, email)
  await expect(page.getByRole('alert')).toHaveText('These credentials do not match our records.')
  await page.getByLabel('Password', { exact: true }).fill('new-password-1')
  await page.getByRole('button', { name: 'Sign in', exact: true }).last().click()
  await signedInAs(page, email)

  await page.goto(resetLink)
  await page.getByLabel('New password', { exact: true }).fill('new-password-2')
  await page.getByRole('button', { name: 'Save password' }).click()
  await expect(page.getByRole('alert')).toHaveText(
    'This password reset link is invalid or has expired. Request a new one.',
  )
})
