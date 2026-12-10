import { ref, watch } from 'vue'
import { loadNoteView, saveNoteView } from '@/services/noteViewStorage'

// List or Cards for the notes, remembered on this device.
export function useNoteView() {
  const view = ref(loadNoteView())
  watch(view, (newView) => saveNoteView(newView))
  return view
}
