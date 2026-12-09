import { randomUUID } from 'node:crypto'
import process from 'node:process'
import { expect } from '@playwright/test'

const mailpit = process.env.MAILPIT_URL ?? 'http://localhost:8025'

type MessageSummary = { ID: string }

/** A new address for each test, so tests share the database without clashing. */
export function newEmail() {
  return `${randomUUID()}@example.com`
}

async function messagesTo(email: string) {
  const query = new URLSearchParams({ query: `to:"${email}"` })
  const response = await fetch(`${mailpit}/api/v1/search?${query}`)
  const { messages } = (await response.json()) as { messages: MessageSummary[] }
  return messages
}

/**
 * The path of a link in the newest email sent to the address, after the expected
 * number of emails has arrived. The link's host is the API's APP_URL, so tests open
 * the path on their own server.
 */
async function linkPath(email: string, count: number, link: RegExp) {
  let newest: MessageSummary | undefined
  await expect
    .poll(async () => {
      const messages = await messagesTo(email)
      newest = messages[0]
      return messages.length
    })
    .toBe(count)
  if (!newest) throw new Error(`No email to ${email}`)
  const response = await fetch(`${mailpit}/api/v1/message/${newest.ID}`)
  const { Text } = (await response.json()) as { Text: string }
  const found = Text.match(link)?.[0]
  if (!found) throw new Error(`No link matching ${link} in the email to ${email}`)
  const url = new URL(found)
  return `${url.pathname}${url.search}`
}

/** The confirmation link of the newest email, the count-th to the address. */
export function confirmationPath(email: string, count = 1) {
  return linkPath(email, count, /https?:\/\/\S+\/api\/email\/verify\/[^\s)\]]+/)
}

/** The password reset link of the newest email, the count-th to the address. */
export function passwordResetPath(email: string, count: number) {
  return linkPath(email, count, /https?:\/\/\S+\/\?password-reset=[^\s)\]]+/)
}
