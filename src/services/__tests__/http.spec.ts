import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.hoisted(() => {
  vi.stubEnv('VITE_API_URL', '/api/')
})

import { ApiError, apiRequest, apiSend, onUnauthorized } from '@/services/http'

const fetchMock = vi.fn<typeof fetch>()

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

async function rejection(promise: Promise<unknown>) {
  const error = await promise.then(
    () => undefined,
    (cause: unknown) => cause,
  )
  expect(error).toBeInstanceOf(ApiError)
  return error as ApiError
}

describe('apiRequest', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })
  afterEach(() => {
    document.cookie = 'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT'
  })

  it('sends JSON with the session cookie to the API address and returns the answer', async () => {
    fetchMock.mockResolvedValue(json({ id: 'a' }))

    await expect(
      apiRequest('/login', { method: 'POST', body: { email: 'a@example.com' } }),
    ).resolves.toEqual({ id: 'a' })

    const [url, init] = fetchMock.mock.calls[0] ?? []
    expect(url).toBe('/api/login')
    expect(init?.method).toBe('POST')
    expect(init?.credentials).toBe('same-origin')
    expect(init?.body).toBe('{"email":"a@example.com"}')
    const headers = new Headers(init?.headers)
    expect(headers.get('Accept')).toBe('application/json')
    expect(headers.get('Content-Type')).toBe('application/json')
  })

  it('passes the decoded XSRF-TOKEN cookie as a header', async () => {
    document.cookie = 'XSRF-TOKEN=abc%3D%3D'
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))

    await expect(apiSend('/logout', { method: 'POST' })).resolves.toBeUndefined()

    expect(new Headers(fetchMock.mock.calls[0]?.[1]?.headers).get('X-XSRF-TOKEN')).toBe('abc==')
  })

  it('reports the first validation message from Laravel', async () => {
    fetchMock.mockResolvedValue(
      json(
        {
          message: 'The email has already been taken. (and 1 more error)',
          errors: { email: ['The email has already been taken.'], password: ['Too short.'] },
        },
        422,
      ),
    )

    const error = await rejection(apiRequest('/register', { method: 'POST', body: {} }))

    expect(error.message).toBe('The email has already been taken.')
    expect(error.status).toBe(422)
  })

  it('tells listeners when the session has ended', async () => {
    const listener = vi.fn<() => void>()
    const stop = onUnauthorized(listener)
    fetchMock.mockResolvedValue(json({ message: 'Unauthenticated.' }, 401))

    expect((await rejection(apiRequest('/user'))).status).toBe(401)
    expect(listener).toHaveBeenCalledOnce()

    stop()
    await rejection(apiRequest('/user'))
    expect(listener).toHaveBeenCalledOnce()
  })

  it.each([
    [419, 'Your session has expired. Please reload the page.'],
    [429, 'Too many attempts. Please wait a minute and try again.'],
    [500, 'Something went wrong on the server. Please try again.'],
  ])('explains a %i answer without server details', async (status, message) => {
    fetchMock.mockResolvedValue(json({ message: 'Server Error' }, status))

    expect((await rejection(apiRequest('/user'))).message).toBe(message)
  })

  it('reports a network failure', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))

    const error = await rejection(apiRequest('/user'))

    expect(error.message).toBe('Could not reach the server. Check your connection and try again.')
    expect(error.status).toBe(0)
  })
})
