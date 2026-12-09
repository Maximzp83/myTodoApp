/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** The Laravel API, usually `/api`. When set, accounts use it instead of Supabase. */
  readonly VITE_API_URL?: string
  readonly VITE_SUPABASE_URL?: string
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string
}
