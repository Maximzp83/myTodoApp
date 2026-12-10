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
