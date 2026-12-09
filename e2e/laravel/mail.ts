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
 * The path of the newest confirmation link sent to the address, after the expected
 * number of emails has arrived. The link's host is the API's APP_URL, so tests open
 * the path on their own server.
 */
export async function confirmationPath(email: string, count = 1) {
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
  const link = Text.match(/https?:\/\/\S+\/api\/email\/verify\/[^\s)\]]+/)?.[0]
  if (!link) throw new Error(`No confirmation link in the email to ${email}`)
  const url = new URL(link)
  return `${url.pathname}${url.search}`
}
