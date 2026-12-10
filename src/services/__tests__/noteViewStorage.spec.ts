import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  loadNotePreviews,
  loadNoteView,
  saveNotePreviews,
  saveNoteView,
} from '@/services/noteViewStorage'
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

  it('shows the previews until they are turned off, and again when turned on', () => {
    expect(loadNotePreviews()).toBe(true)

    expect(saveNotePreviews(false)).toBe(true)
    expect(loadNotePreviews()).toBe(false)
    expect(saveNotePreviews(true)).toBe(true)
    expect(loadNotePreviews()).toBe(true)
  })

  it('shows the previews when storage cannot be read, and reports when it cannot save', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Storage unavailable')
    })
    expect(loadNotePreviews()).toBe(true)

    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Storage unavailable')
    })
    expect(saveNotePreviews(false)).toBe(false)
  })
})
