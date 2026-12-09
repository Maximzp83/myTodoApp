import * as laravelAuth from '@/services/laravelAuth'
import * as supabaseAuth from '@/services/supabaseAuth'
import { isApiConfigured } from '@/services/http'
import { isCloudConfigured } from '@/services/supabase'

// Accounts move from Supabase to the Laravel API: a build with VITE_API_URL signs in
// through Laravel, as production does.
const backend = isApiConfigured ? laravelAuth : supabaseAuth

export const isAuthConfigured = isApiConfigured || isCloudConfigured
export const { getCurrentUser, onAccountChange, signIn, signUp, signOut } = backend

// Only the Laravel API resets passwords; Supabase is on its way out.
export const canResetPassword = isApiConfigured
export const { requestPasswordReset, resetPassword } = laravelAuth

export function takePasswordReset() {
  return isApiConfigured ? laravelAuth.takePasswordReset() : null
}

export function takeEmailConfirmation() {
  // Supabase returns from its confirmation link signed in, with nothing to report.
  return isApiConfigured ? laravelAuth.takeEmailConfirmation() : null
}
