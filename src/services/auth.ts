import { ApiError, apiRequest, apiSend, isApiConfigured, onUnauthorized } from '@/services/http'
import type { AccountUser, EmailConfirmation, PasswordReset } from '@/types/auth'

/** Accounts need the API's address: a build without VITE_API_URL cannot sign in. */
export const isAuthConfigured = isApiConfigured

function accountUser(value: unknown): AccountUser {
  if (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    typeof value.id === 'string' &&
    'email' in value &&
    typeof value.email === 'string'
  ) {
    return { id: value.id, email: value.email }
  }
  throw new Error('The server sent an unexpected answer. Please try again.')
}

// The session cookie is shared by all tabs, but each tab keeps its own copy of the
// account. A tab that signs in or out tells the others to check theirs.
let channel: BroadcastChannel | undefined
function accountChannel() {
  if (typeof BroadcastChannel === 'undefined') return undefined
  channel ??= new BroadcastChannel('account')
  return channel
}

function announceAccountChange() {
  accountChannel()?.postMessage('changed')
}

export async function getCurrentUser() {
  try {
    return accountUser(await apiRequest('/user'))
  } catch (cause) {
    if (cause instanceof ApiError && cause.status === 401) return null
    throw cause
  }
}

export function onAccountChange(callback: (user: AccountUser | null) => void) {
  const recheck = () => {
    // A failed check keeps the current account; the next request shows the error.
    getCurrentUser().then(callback, () => undefined)
  }
  accountChannel()?.addEventListener('message', recheck)
  const stopUnauthorized = onUnauthorized(() => callback(null))
  return () => {
    accountChannel()?.removeEventListener('message', recheck)
    stopUnauthorized()
  }
}

export async function signIn(email: string, password: string) {
  const user = accountUser(
    await apiRequest('/login', { method: 'POST', body: { email, password } }),
  )
  announceAccountChange()
  return user
}

export async function signUp(email: string, password: string) {
  await apiSend('/register', { method: 'POST', body: { email, password } })
  // The account signs in after its email is confirmed.
  return null
}

export async function signOut() {
  await apiSend('/logout', { method: 'POST' })
  announceAccountChange()
}

const confirmationParam = 'email-confirmation'

/**
 * Reads, then removes from the address, the outcome of a confirmation link that did
 * not sign in. A link that confirmed the email returns signed in, without one.
 */
export function takeEmailConfirmation(): EmailConfirmation | null {
  const url = new URL(window.location.href)
  const value = url.searchParams.get(confirmationParam)
  if (value === null) return null
  url.searchParams.delete(confirmationParam)
  window.history.replaceState(window.history.state, '', url)
  return value === 'already-confirmed' ? 'already-confirmed' : 'invalid'
}

/** Emails a reset link if an account uses this email; the answer does not say which. */
export async function requestPasswordReset(email: string) {
  await apiSend('/forgot-password', { method: 'POST', body: { email } })
}

/** Sets the new password with a reset link's token. The account is then signed in. */
export async function resetPassword(reset: PasswordReset, password: string) {
  const user = accountUser(
    await apiRequest('/reset-password', { method: 'POST', body: { ...reset, password } }),
  )
  announceAccountChange()
  return user
}

const resetParams = ['password-reset', 'email']

/**
 * Reads, then removes from the address, the token and email of a reset link, so the
 * token does not stay in the address bar or the browser history.
 */
export function takePasswordReset(): PasswordReset | null {
  const url = new URL(window.location.href)
  const token = url.searchParams.get('password-reset')
  const email = url.searchParams.get('email')
  if (token === null) return null
  for (const param of resetParams) url.searchParams.delete(param)
  window.history.replaceState(window.history.state, '', url)
  return token && email ? { email, token } : null
}
