import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.hoisted(() => {
  vi.stubEnv('VITE_API_URL', '/api')
})

import {
  getCurrentUser,
  onAccountChange,
  signIn,
  signOut,
  signUp,
  takeEmailConfirmation,
  takePasswordReset,
  requestPasswordReset,
  resetPassword,
} from '@/services/laravelAuth'
import type { AccountUser } from '@/types/auth'

const fetchMock = vi.fn<typeof fetch>()
const user: AccountUser = { id: 'account-a', email: 'a@example.com' }

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

/** A second tab: its own channel with the name the app uses. */
function otherTab() {
  const channel = new BroadcastChannel('account')
  const messages: unknown[] = []
  channel.addEventListener('message', (event) => messages.push(event.data))
  return { channel, messages }
}

describe('Laravel accounts', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })
  afterEach(() => {
    window.history.replaceState(null, '', '/')
  })

  it('returns the signed-in account, or nobody for a missing session', async () => {
    fetchMock.mockResolvedValueOnce(json(user))
    await expect(getCurrentUser()).resolves.toEqual(user)

    fetchMock.mockResolvedValueOnce(json({ message: 'Unauthenticated.' }, 401))
    await expect(getCurrentUser()).resolves.toBeNull()

    fetchMock.mockResolvedValueOnce(json({ message: 'Server Error' }, 500))
    await expect(getCurrentUser()).rejects.toThrow('Something went wrong on the server.')
  })

  it('signs in and tells the other tabs', async () => {
    const tab = otherTab()
    fetchMock.mockResolvedValue(json(user))

    await expect(signIn('a@example.com', 'password123')).resolves.toEqual(user)

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/login',
      expect.objectContaining({ method: 'POST' }),
    )
    expect(fetchMock.mock.calls[0]?.[1]?.body).toBe(
      '{"email":"a@example.com","password":"password123"}',
    )
    await vi.waitFor(() => expect(tab.messages).toEqual(['changed']))
    tab.channel.close()
  })

  it('registers without signing in, because the email must be confirmed first', async () => {
    fetchMock.mockResolvedValue(json(user, 201))

    await expect(signUp('a@example.com', 'password123')).resolves.toBeNull()
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/register',
      expect.objectContaining({ method: 'POST' }),
    )
  })

  it('rechecks the account when another tab signs in or out', async () => {
    const tab = otherTab()
    const callback = vi.fn<(user: AccountUser | null) => void>()
    const stop = onAccountChange(callback)
    fetchMock.mockResolvedValue(json({ message: 'Unauthenticated.' }, 401))

    tab.channel.postMessage('changed')

    await vi.waitFor(() => expect(callback).toHaveBeenLastCalledWith(null))
    expect(fetchMock).toHaveBeenCalledWith('/api/user', expect.anything())
    stop()
    tab.channel.close()
  })

  it('signs out when any request finds the session ended', async () => {
    const callback = vi.fn<(user: AccountUser | null) => void>()
    const stop = onAccountChange(callback)
    fetchMock.mockResolvedValue(json({ message: 'Unauthenticated.' }, 401))

    await expect(signOut()).rejects.toThrow('Unauthenticated.')

    expect(callback).toHaveBeenCalledWith(null)
    stop()
  })

  it('signs out and tells the other tabs', async () => {
    const tab = otherTab()
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))

    await signOut()

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/logout',
      expect.objectContaining({ method: 'POST' }),
    )
    await vi.waitFor(() => expect(tab.messages).toEqual(['changed']))
    tab.channel.close()
  })

  it('reads the outcome of a confirmation link once and removes it from the address', () => {
    window.history.replaceState(null, '', '/notes?email-confirmation=already-confirmed')

    expect(takeEmailConfirmation()).toBe('already-confirmed')
    expect(window.location.search).toBe('')
    expect(window.location.pathname).toBe('/notes')
    expect(takeEmailConfirmation()).toBeNull()

    window.history.replaceState(null, '', '/?email-confirmation=unexpected')
    expect(takeEmailConfirmation()).toBe('invalid')
  })

  it('reads a reset link once and removes its token and email from the address', () => {
    window.history.replaceState(null, '', '/?password-reset=token-1&email=a%40example.com')

    expect(takePasswordReset()).toEqual({ email: 'a@example.com', token: 'token-1' })
    expect(window.location.search).toBe('')
    expect(window.location.pathname).toBe('/')
    expect(takePasswordReset()).toBeNull()

    window.history.replaceState(null, '', '/?password-reset=token-1')
    expect(takePasswordReset()).toBeNull()
    expect(window.location.search).toBe('')
  })

  it('asks for a reset link and sets the new password with the token', async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }))
    fetchMock.mockResolvedValueOnce(json(user))

    await requestPasswordReset('a@example.com')
    await expect(
      resetPassword({ email: 'a@example.com', token: 'token-1' }, 'new-password'),
    ).resolves.toEqual(user)

    const sent = fetchMock.mock.calls.map(([url, init]) => [url, JSON.parse(String(init?.body))])
    expect(sent).toEqual([
      ['/api/forgot-password', { email: 'a@example.com' }],
      [
        '/api/reset-password',
        { email: 'a@example.com', token: 'token-1', password: 'new-password' },
      ],
    ])
  })
})
