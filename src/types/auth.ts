export interface AccountUser {
  id: string
  email: string
}

export type AuthMode = 'sign-in' | 'sign-up'

/** A password reset link opened in the app: the account's email and the link's token. */
export interface PasswordReset {
  email: string
  token: string
}

/** How a confirmation link that did not sign in ended. */
export type EmailConfirmation = 'already-confirmed' | 'invalid'
