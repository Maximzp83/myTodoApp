import * as laravelAuth from '@/services/laravelAuth'
import * as supabaseAuth from '@/services/supabaseAuth'
import { isApiConfigured } from '@/services/http'
import { isCloudConfigured } from '@/services/supabase'

// Accounts move from Supabase to the Laravel API. Until production switches over,
// a build with VITE_API_URL signs in through Laravel; tasks and notes still use Supabase.
const backend = isApiConfigured ? laravelAuth : supabaseAuth

export const isAuthConfigured = isApiConfigured || isCloudConfigured
export const { getCurrentUser, onAccountChange, signIn, signUp, signOut } = backend

export function takeEmailConfirmation() {
  // Supabase returns from its confirmation link signed in, with nothing to report.
  return isApiConfigured ? laravelAuth.takeEmailConfirmation() : null
}
