import { NoteView } from '@/types/note'

const STORAGE_KEY = 'vue-ts-todo.note-view'

export function loadNoteView(): NoteView {
  try {
    return localStorage.getItem(STORAGE_KEY) === NoteView.Cards ? NoteView.Cards : NoteView.List
  } catch {
    return NoteView.List
  }
}

export function saveNoteView(view: NoteView): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, view)
    return true
  } catch {
    return false
  }
}

const PREVIEWS_KEY = 'vue-ts-todo.note-previews'

// The notes show the start of their text until that is turned off on this device.
export function loadNotePreviews(): boolean {
  try {
    return localStorage.getItem(PREVIEWS_KEY) !== 'hidden'
  } catch {
    return true
  }
}

export function saveNotePreviews(show: boolean): boolean {
  try {
    localStorage.setItem(PREVIEWS_KEY, show ? 'shown' : 'hidden')
    return true
  } catch {
    return false
  }
}
