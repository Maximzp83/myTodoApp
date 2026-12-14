/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** The Laravel API, usually `/api`. Without it the app cannot sign in. */
  readonly VITE_API_URL?: string
}
