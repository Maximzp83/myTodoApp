import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { loadNoteView, saveNoteView } from '@/services/noteViewStorage'
import { NoteView } from '@/types/note'

describe('noteViewStorage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('shows the list until the cards are chosen', () => {
    expect(loadNoteView()).toBe(NoteView.List)

    expect(saveNoteView(NoteView.Cards)).toBe(true)
    expect(loadNoteView()).toBe(NoteView.Cards)
  })

  it('shows the list for an unrecognised value or unreadable storage', () => {
    localStorage.setItem('vue-ts-todo.note-view', 'table')
    expect(loadNoteView()).toBe(NoteView.List)

    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Storage unavailable')
    })
    expect(loadNoteView()).toBe(NoteView.List)
  })

  it('reports when storage cannot save the view', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Storage unavailable')
    })

    expect(saveNoteView(NoteView.Cards)).toBe(false)
  })
})
