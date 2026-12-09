// The Laravel API. The app and the API share one origin (Firebase Hosting forwards
// /api to it; the Vite servers proxy it locally), so the session cookie is first-party.
const apiUrl = import.meta.env.VITE_API_URL?.trim().replace(/\/$/, '')
export const isApiConfigured = Boolean(apiUrl)

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

type UnauthorizedListener = () => void
const unauthorizedListeners = new Set<UnauthorizedListener>()

/** Calls the listener whenever the API answers that the session has ended. */
export function onUnauthorized(listener: UnauthorizedListener) {
  unauthorizedListeners.add(listener)
  return () => unauthorizedListeners.delete(listener)
}

// Browsers mark same-origin requests with Sec-Fetch-Site, which Laravel accepts
// against cross-site request forgery. The token from its XSRF-TOKEN cookie is a
// second way to pass that check.
function xsrfToken() {
  const value = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]*)/)?.[1]
  return value ? decodeURIComponent(value) : undefined
}

function firstMessage(body: unknown) {
  if (typeof body !== 'object' || body === null) return undefined
  if ('errors' in body && typeof body.errors === 'object' && body.errors !== null) {
    for (const messages of Object.values(body.errors)) {
      if (Array.isArray(messages) && typeof messages[0] === 'string') return messages[0]
    }
  }
  return 'message' in body && typeof body.message === 'string' ? body.message : undefined
}

async function failure(response: Response) {
  if (response.status === 419)
    return new ApiError('Your session has expired. Please reload the page.', response.status)
  if (response.status === 429)
    return new ApiError('Too many attempts. Please wait a minute and try again.', response.status)
  if (response.status >= 500)
    return new ApiError('Something went wrong on the server. Please try again.', response.status)
  const body: unknown = await response.json().catch(() => undefined)
  return new ApiError(
    firstMessage(body) ?? 'The request failed. Please try again.',
    response.status,
  )
}

type RequestOptions = { method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'; body?: unknown }

async function send(path: string, options: RequestOptions) {
  if (!apiUrl) throw new Error('Account services are unavailable. Please contact the site owner.')
  const headers = new Headers({ Accept: 'application/json' })
  if (options.body !== undefined) headers.set('Content-Type', 'application/json')
  const token = xsrfToken()
  if (token) headers.set('X-XSRF-TOKEN', token)

  let response: Response
  try {
    response = await fetch(`${apiUrl}${path}`, {
      method: options.method ?? 'GET',
      headers,
      credentials: 'same-origin',
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    })
  } catch {
    throw new ApiError('Could not reach the server. Check your connection and try again.', 0)
  }

  if (response.status === 401) unauthorizedListeners.forEach((listener) => listener())
  if (!response.ok) throw await failure(response)
  return response
}

/**
 * Sends a request and returns the JSON answer. T is the answer's type from
 * src/types/api.ts, which is generated from the API's own description.
 */
export async function apiRequest<T = unknown>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  return (await send(path, options)).json()
}

/** Sends a request whose answer has no body (204). */
export async function apiSend(path: string, options: RequestOptions = {}) {
  await send(path, options)
}
