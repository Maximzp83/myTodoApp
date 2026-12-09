import { ApiError, apiRequest, apiSend } from '@/services/http'
import type { components } from '@/types/api'
import type { Note, NoteDraft, NoteTab } from '@/types/note'

// Notes and their tabs in the Laravel API. It knows the account from the session.
type Schemas = components['schemas']

function toNote(resource: Schemas['NoteResource']): Note {
  return {
    id: resource.id,
    tabId: resource.tabId,
    title: resource.title,
    content: resource.content,
    createdAt: resource.createdAt,
    position: resource.position,
  }
}

function toNoteTab({ id, name }: Schemas['NoteTabResource']): NoteTab {
  return { id, name }
}

export async function fetchNotesData() {
  const [tabs, notes] = await Promise.all([
    apiRequest<Schemas['NoteTabResource'][]>('/note-tabs'),
    apiRequest<Schemas['NoteResource'][]>('/notes'),
  ])
  return { tabs: tabs.map(toNoteTab), notes: notes.map(toNote) }
}

export async function createTab(name: string) {
  const body: Schemas['NoteTabRequest'] = { name }
  return toNoteTab(
    await apiRequest<Schemas['NoteTabResource']>('/note-tabs', { method: 'POST', body }),
  )
}

export async function renameTab(id: string, name: string) {
  const body: Schemas['NoteTabRequest'] = { name }
  return toNoteTab(
    await apiRequest<Schemas['NoteTabResource']>(`/note-tabs/${id}`, { method: 'PATCH', body }),
  )
}

/** Its notes move to General. */
export async function deleteTab(id: string) {
  await apiSend(`/note-tabs/${id}`, { method: 'DELETE' })
  return id
}

function noteBody(draft: NoteDraft): Schemas['NoteRequest'] {
  return { tabId: draft.tabId, title: draft.title, content: draft.content }
}

export async function createNote(draft: NoteDraft) {
  return toNote(
    await apiRequest<Schemas['NoteResource']>('/notes', { method: 'POST', body: noteBody(draft) }),
  )
}

export async function updateNote(id: string, draft: NoteDraft) {
  return toNote(
    await apiRequest<Schemas['NoteResource']>(`/notes/${id}`, {
      method: 'PATCH',
      body: noteBody(draft),
    }),
  )
}

// Places a note right after another one (at the top when afterId is null). The API
// renumbers the account's notes and returns every note's new position.
export async function reorderNote(id: string, afterId: string | null) {
  const body: Schemas['MoveNoteRequest'] = { afterId }
  const positions = await apiRequest<Schemas['NotePositionResource'][]>(`/notes/${id}/move`, {
    method: 'POST',
    body,
  })
  return new Map(positions.map((note) => [note.id, note.position]))
}

/** Returns the deleted ids; a note already deleted elsewhere counts as deleted. */
export async function deleteNote(id: string) {
  try {
    await apiSend(`/notes/${id}`, { method: 'DELETE' })
  } catch (cause) {
    if (!(cause instanceof ApiError && cause.status === 404)) throw cause
  }
  return [id]
}
