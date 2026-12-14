import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as api from '@/services/auth'
import { useAuthStore } from '@/stores/auth'
import type { AccountUser } from '@/types/auth'

vi.mock('@/services/auth')
vi.mock('@/services/http', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/services/http')>()),
  isApiConfigured: true,
}))
const user: AccountUser = { id: 'account-a', email: 'a@example.com' }
let notify: (user: AccountUser | null) => void

describe('auth store', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    setActivePinia(createPinia())
    vi.mocked(api.getCurrentUser).mockResolvedValue(null)
    vi.mocked(api.onAccountChange).mockImplementation((callback) => {
      notify = callback
      return vi.fn<() => void>()
    })
  })

  it('restores an existing session and listens for sign-out', async () => {
    vi.mocked(api.getCurrentUser).mockResolvedValue(user)
    const store = useAuthStore()
    await store.initialize()
    expect(store.user).toEqual(user)
    expect(store.initialized).toBe(true)
    notify(null)
    expect(store.user).toBeNull()
  })

  it('does not overwrite a newer auth event with an initial response', async () => {
    vi.mocked(api.getCurrentUser).mockImplementation(async () => {
      notify(user)
      return null
    })
    const store = useAuthStore()
    await store.initialize()
    expect(store.user).toEqual(user)
  })

  it('signs in with trimmed email and leaves the password unchanged', async () => {
    vi.mocked(api.signIn).mockResolvedValue(user)
    const store = useAuthStore()
    await store.authenticate('sign-in', '  a@example.com  ', ' password ')
    expect(api.signIn).toHaveBeenCalledWith('a@example.com', ' password ')
    expect(store.user).toEqual(user)
    expect(store.busy).toBe(false)
  })

  it('requests email confirmation when signup has no session', async () => {
    vi.mocked(api.signUp).mockResolvedValue(null)
    const store = useAuthStore()
    await store.authenticate('sign-up', user.email, 'password123')
    expect(store.user).toBeNull()
    expect(store.notice).toContain('Check your email')
  })

  it('shows errors without signing in when credentials are rejected', async () => {
    vi.mocked(api.signIn).mockRejectedValue(new Error('Invalid login credentials'))
    const store = useAuthStore()
    await store.authenticate('sign-in', user.email, 'wrong-password')
    expect(store.user).toBeNull()
    expect(store.error).toBe('Invalid login credentials')
  })

  it('clears the session on successful logout', async () => {
    vi.mocked(api.getCurrentUser).mockResolvedValue(user)
    vi.mocked(api.signOut).mockResolvedValue()
    const store = useAuthStore()
    await store.initialize()
    await store.logout()
    expect(store.user).toBeNull()
    expect(api.signOut).toHaveBeenCalledTimes(1)
  })

  it('explains a confirmation link that could not sign in', async () => {
    vi.mocked(api.takeEmailConfirmation).mockReturnValue('invalid')
    const store = useAuthStore()
    store.takeEmailLink()
    await store.initialize()
    expect(store.user).toBeNull()
    expect(store.error).toBe(
      'This confirmation link is invalid or has expired. Sign in to get a new one.',
    )
  })

  it('asks to sign in after a link for an already confirmed email', async () => {
    vi.mocked(api.takeEmailConfirmation).mockReturnValue('already-confirmed')
    const store = useAuthStore()
    store.takeEmailLink()
    await store.initialize()
    expect(store.notice).toBe('Your email is already confirmed. Please sign in.')
    expect(store.error).toBe('')
  })

  it('opens a reset link from the address, saves the new password, and signs in', async () => {
    const reset = { email: 'a@example.com', token: 'token-1' }
    vi.mocked(api.takePasswordReset).mockReturnValue(reset)
    vi.mocked(api.resetPassword).mockResolvedValue(user)
    const store = useAuthStore()
    store.takeEmailLink()
    await store.initialize()
    expect(store.passwordReset).toEqual(reset)

    await store.resetPassword('new-password')

    expect(api.resetPassword).toHaveBeenCalledWith(reset, 'new-password')
    expect(store.user).toEqual(user)
    expect(store.passwordReset).toBeNull()
  })

  it('keeps the reset link after a failed reset until it is dismissed', async () => {
    vi.mocked(api.takePasswordReset).mockReturnValue({ email: 'a@example.com', token: 'old' })
    vi.mocked(api.resetPassword).mockRejectedValue(
      new Error('This password reset link is invalid or has expired. Request a new one.'),
    )
    const store = useAuthStore()
    store.takeEmailLink()
    await store.initialize()

    await store.resetPassword('new-password')

    expect(store.error).toBe(
      'This password reset link is invalid or has expired. Request a new one.',
    )
    expect(store.passwordReset).not.toBeNull()
    expect(store.user).toBeNull()
    store.dismissPasswordReset()
    expect(store.passwordReset).toBeNull()
    expect(store.error).toBe('')
  })

  it('asks for a reset link without saying whether the account exists', async () => {
    vi.mocked(api.requestPasswordReset).mockResolvedValue()
    const store = useAuthStore()

    await store.requestPasswordReset('  a@example.com ')

    expect(api.requestPasswordReset).toHaveBeenCalledWith('a@example.com')
    expect(store.notice).toBe(
      'If an account uses this email, we sent it a link to set a new password. The link works for 60 minutes.',
    )
  })
})
