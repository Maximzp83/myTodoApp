import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useNotesStore } from '@/stores/notes'
import { useTodoStore } from '@/stores/todo'

// Refresh in the account menu reloads the section on screen: the tasks or the notes.
export function useSectionRefresh() {
  const route = useRoute()
  const notesStore = useNotesStore()
  const todoStore = useTodoStore()
  const onTasks = computed(() => route.name === 'tasks')
  const refreshing = computed(() => (onTasks.value ? todoStore.busy : notesStore.loading))

  function refresh() {
    void (onTasks.value ? todoStore.refresh() : notesStore.refresh())
  }

  return { refreshing, refresh }
}
