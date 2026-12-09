import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.hoisted(() => {
  vi.stubEnv('VITE_API_URL', '/api')
})

import {
  createNote,
  deleteNote,
  deleteTab,
  fetchNotesData,
  reorderNote,
  updateNote,
} from '@/services/laravelNotesApi'
import type { components } from '@/types/api'

const fetchMock = vi.fn<typeof fetch>()
const note: components['schemas']['NoteResource'] = {
  id: 'note-a',
  tabId: null,
  title: 'Plan',
  content: '  Hike\nCinema  ',
  createdAt: '2026-12-09T10:00:00.123456Z',
  position: -1765274400123,
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function sent(call = 0) {
  const [url, init] = fetchMock.mock.calls[call] ?? []
  return { url, method: init?.method, body: init?.body ? JSON.parse(String(init.body)) : undefined }
}

describe('Laravel notes and tabs', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })

  it('loads tabs and notes together', async () => {
    fetchMock.mockImplementation(async (url) =>
      String(url) === '/api/note-tabs' ? json([{ id: 'tab-a', name: 'Ideas' }]) : json([note]),
    )

    await expect(fetchNotesData()).resolves.toEqual({
      tabs: [{ id: 'tab-a', name: 'Ideas' }],
      notes: [note],
    })
  })

  it('sends the whole draft when creating and saving a note', async () => {
    fetchMock.mockImplementation(async () => json(note))
    const draft = { tabId: 'tab-a', title: 'Plan', content: '  Hike\nCinema  ' }

    await expect(createNote(draft)).resolves.toEqual(note)
    await updateNote('note-a', draft)

    expect([sent(0), sent(1)]).toEqual([
      { url: '/api/notes', method: 'POST', body: draft },
      { url: '/api/notes/note-a', method: 'PATCH', body: draft },
    ])
  })

  it('moves a note and returns every note’s new position', async () => {
    fetchMock.mockResolvedValue(
      json([
        { id: 'note-a', position: 2 },
        { id: 'note-b', position: 1 },
      ]),
    )

    const positions = await reorderNote('note-a', 'note-b')

    expect(sent()).toEqual({
      url: '/api/notes/note-a/move',
      method: 'POST',
      body: { afterId: 'note-b' },
    })
    expect([...positions]).toEqual([
      ['note-a', 2],
      ['note-b', 1],
    ])
  })

  it('reports why a move was rejected', async () => {
    fetchMock.mockResolvedValue(
      json({ errors: { afterId: ['Your notes changed. Refresh and try again.'] } }, 422),
    )

    await expect(reorderNote('note-a', null)).rejects.toThrow(
      'Your notes changed. Refresh and try again.',
    )
  })

  it('deletes a tab, and treats a note that is already gone as deleted', async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }))
    fetchMock.mockResolvedValueOnce(json({ message: 'Not Found' }, 404))

    await expect(deleteTab('tab-a')).resolves.toBe('tab-a')
    await expect(deleteNote('note-a')).resolves.toEqual(['note-a'])

    expect(sent(0)).toEqual({ url: '/api/note-tabs/tab-a', method: 'DELETE', body: undefined })
    expect(sent(1)).toEqual({ url: '/api/notes/note-a', method: 'DELETE', body: undefined })
  })
})
