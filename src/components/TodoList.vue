<script setup lang="ts">
import EmptyState from '@/components/EmptyState.vue'
import TodoItem from '@/components/TodoItem.vue'
import type { TodoCategory } from '@/types/category'
import type { Todo } from '@/types/todo'

defineProps<{
  todos: Todo[]
  categories: TodoCategory[]
  togglingIds: ReadonlySet<string>
  showCategory: boolean
  // Whether the tab has tasks that the filters hide, when none are shown.
  hasHiddenTodos: boolean
}>()

const emit = defineEmits<{
  toggle: [id: string]
  remove: [id: string]
  move: [id: string, categoryId: string | null]
  openNote: [id: string]
  add: []
  showAll: []
}>()
</script>

<template>
  <!-- Tasks slide in when added and out when deleted or filtered out; the others move up. -->
  <TransitionGroup
    v-if="todos.length > 0"
    tag="ul"
    name="todo"
    class="todo-list"
    aria-label="Todo list"
  >
    <TodoItem
      v-for="todo in todos"
      :key="todo.id"
      :todo="todo"
      :categories="categories"
      :toggling="togglingIds.has(todo.id)"
      :show-category="showCategory"
      @toggle="emit('toggle', $event)"
      @remove="emit('remove', $event)"
      @move="(id, categoryId) => emit('move', id, categoryId)"
      @open-note="emit('openNote', $event)"
    />
  </TransitionGroup>
  <EmptyState
    v-else-if="hasHiddenTodos"
    title="No tasks match these filters."
    hint="The tasks of this tab are hidden by the status or priority you chose."
    action="Show all tasks"
    @action="emit('showAll')"
  >
    <template #icon>
      <svg
        viewBox="0 0 24 24"
        width="24"
        height="24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
      >
        <path d="M4 7h16M7 12h10M10 17h4" />
      </svg>
    </template>
  </EmptyState>
  <EmptyState
    v-else
    title="No tasks here yet."
    hint="Add the first one and give it a priority if it matters."
    action="Add a task"
    @action="emit('add')"
  >
    <template #icon>
      <svg
        viewBox="0 0 24 24"
        width="24"
        height="24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <rect x="4" y="4" width="16" height="16" rx="3" />
        <path d="m8.5 12 2.5 2.5 4.5-5" />
      </svg>
    </template>
  </EmptyState>
</template>
