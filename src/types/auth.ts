export interface AccountUser {
  id: string
  email: string
}

export type AuthMode = 'sign-in' | 'sign-up'

/** How a confirmation link that did not sign in ended. */
export type EmailConfirmation = 'already-confirmed' | 'invalid'
