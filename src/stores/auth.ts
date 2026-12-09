import { onScopeDispose, ref } from 'vue'
import { defineStore } from 'pinia'
import * as authService from '@/services/auth'
import { errorMessage } from '@/services/errors'
import type { AccountUser, AuthMode, PasswordReset } from '@/types/auth'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<AccountUser | null>(null)
  const initialized = ref(false)
  const busy = ref(false)
  const error = ref('')
  const notice = ref('')
  const configured = authService.isAuthConfigured
  const canResetPassword = authService.canResetPassword
  /** A reset link opened in this tab, until the new password is saved or dismissed. */
  const passwordReset = ref<PasswordReset | null>(null)
  let initializing = false
  let accountVersion = 0
  let unsubscribe: (() => void) | undefined

  function setUser(nextUser: AccountUser | null) {
    accountVersion += 1
    user.value = nextUser
  }

  /**
   * Takes what an email link brought in the address: a password reset, or the outcome of
   * a confirmation. main.ts calls it before the router starts, because the router's first
   * navigation would write the link's one-time values back into the address.
   */
  function takeEmailLink() {
    passwordReset.value = authService.takePasswordReset()
    const confirmation = authService.takeEmailConfirmation()
    if (confirmation === 'invalid')
      error.value = 'This confirmation link is invalid or has expired. Sign in to get a new one.'
    if (confirmation === 'already-confirmed')
      notice.value = 'Your email is already confirmed. Please sign in.'
  }

  async function initialize() {
    if (initializing || initialized.value) return
    initializing = true
    try {
      if (!configured)
        throw new Error('Account services are unavailable. Please contact the site owner.')
      unsubscribe = authService.onAccountChange(setUser)
      const version = accountVersion
      const currentUser = await authService.getCurrentUser()
      if (version === accountVersion) setUser(currentUser)
    } catch (cause) {
      error.value = errorMessage(cause, 'Could not restore your session. Please try again.')
    } finally {
      initialized.value = true
      initializing = false
    }
  }

  async function authenticate(mode: AuthMode, email: string, password: string) {
    if (busy.value || !configured) return
    busy.value = true
    error.value = ''
    notice.value = ''
    try {
      const nextUser = await (mode === 'sign-up' ? authService.signUp : authService.signIn)(
        email.trim(),
        password,
      )
      setUser(nextUser)
      if (mode === 'sign-up' && !nextUser) {
        notice.value = 'Check your email to confirm your account, then sign in.'
      }
    } catch (cause) {
      error.value = errorMessage(cause, 'Could not sign in. Please try again.')
    } finally {
      busy.value = false
    }
  }

  async function requestPasswordReset(email: string) {
    if (busy.value) return
    busy.value = true
    error.value = ''
    notice.value = ''
    try {
      await authService.requestPasswordReset(email.trim())
      notice.value =
        'If an account uses this email, we sent it a link to set a new password. The link works for 60 minutes.'
    } catch (cause) {
      error.value = errorMessage(cause, 'Could not send the link. Please try again.')
    } finally {
      busy.value = false
    }
  }

  async function resetPassword(password: string) {
    const reset = passwordReset.value
    if (busy.value || !reset) return
    busy.value = true
    error.value = ''
    notice.value = ''
    try {
      setUser(await authService.resetPassword(reset, password))
      passwordReset.value = null
    } catch (cause) {
      error.value = errorMessage(cause, 'Could not save the new password. Please try again.')
    } finally {
      busy.value = false
    }
  }

  function dismissPasswordReset() {
    passwordReset.value = null
    error.value = ''
  }

  async function logout() {
    if (busy.value) return
    busy.value = true
    error.value = ''
    try {
      await authService.signOut()
      setUser(null)
      notice.value = ''
    } catch (cause) {
      error.value = errorMessage(cause, 'Could not sign out. Please try again.')
    } finally {
      busy.value = false
    }
  }

  onScopeDispose(() => unsubscribe?.())
  return {
    user,
    initialized,
    busy,
    configured,
    canResetPassword,
    passwordReset,
    error,
    notice,
    takeEmailLink,
    initialize,
    authenticate,
    requestPasswordReset,
    resetPassword,
    dismissPasswordReset,
    logout,
  }
})
