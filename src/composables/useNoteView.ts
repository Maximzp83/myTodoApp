import { ref, watch } from 'vue'
import {
  loadNotePreviews,
  loadNoteView,
  saveNotePreviews,
  saveNoteView,
} from '@/services/noteViewStorage'

// List or Cards for the notes, remembered on this device.
export function useNoteView() {
  const view = ref(loadNoteView())
  watch(view, (newView) => saveNoteView(newView))
  return view
}

// Whether the notes show the start of their text, remembered on this device.
export function useNotePreviews() {
  const show = ref(loadNotePreviews())
  watch(show, (newShow) => saveNotePreviews(newShow))
  return show
}
