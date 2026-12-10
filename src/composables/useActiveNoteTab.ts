import { computed, ref, type Ref } from 'vue'
import { compareNoteOrder, type Note, type NoteTab, type NoteTabId } from '@/types/note'

export function useActiveNoteTab(
  tabs: Readonly<Ref<readonly NoteTab[]>>,
  notes: Readonly<Ref<readonly Note[]>>,
) {
  const selectedTabId = ref<NoteTabId>(null)

  // A missing tab (deleted here or on another device) falls back to General.
  function existingTabId(tabId: NoteTabId) {
    return tabId !== null && tabs.value.some((tab) => tab.id === tabId) ? tabId : null
  }

  const activeTabId = computed<NoteTabId>({
    get: () => existingTabId(selectedTabId.value),
    set: (tabId) => {
      selectedTabId.value = tabId
    },
  })

  const tabNotes = computed(() =>
    notes.value
      .filter((note) => existingTabId(note.tabId) === activeTabId.value)
      .sort(compareNoteOrder),
  )

  // Notes per tab, with the same fallback to General.
  const tabCounts = computed(() => {
    const counts = new Map<NoteTabId, number>()
    for (const note of notes.value) {
      const tabId = existingTabId(note.tabId)
      counts.set(tabId, (counts.get(tabId) ?? 0) + 1)
    }
    return counts
  })

  return { activeTabId, tabNotes, tabCounts }
}
