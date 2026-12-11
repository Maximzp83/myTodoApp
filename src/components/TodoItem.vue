<script setup lang="ts">
import { computed, useId, useTemplateRef } from 'vue'
import { useDropdown } from '@/composables/useDropdown'
import type { TodoCategory } from '@/types/category'
import { formatTodoDate, prioritiesList, type Todo } from '@/types/todo'

const props = defineProps<{
  todo: Todo
  categories: TodoCategory[]
  toggling: boolean
  // On All tasks each task shows its category; on a category tab it would repeat the tab.
  showCategory: boolean
}>()

const emit = defineEmits<{
  toggle: [id: string]
  remove: [id: string]
  move: [id: string, categoryId: string | null]
  openNote: [id: string]
}>()

const priorityLabel = computed(
  () =>
    prioritiesList.find((priority) => priority.id === props.todo.priorityId)?.label ?? 'Unknown',
)
const categoryName = computed(
  () => props.categories.find((category) => category.id === props.todo.categoryId)?.name,
)

const panelId = useId()
const menu = useTemplateRef('menu')
const menuButton = useTemplateRef('menuButton')
const { open, toggle, close, onFocusOut } = useDropdown(menu, menuButton)

function changeCategory(event: Event) {
  if (event.target instanceof HTMLSelectElement) {
    emit('move', props.todo.id, event.target.value || null)
    event.target.value = props.todo.categoryId ?? ''
    close(true)
  }
}
</script>

<template>
  <li
    class="todo-item"
    :class="{ 'todo-item--completed': todo.completed }"
    :data-priority-id="todo.priorityId"
  >
    <input
      :id="`todo-${todo.id}`"
      class="todo-item__checkbox"
      type="checkbox"
      :checked="todo.completed"
      :disabled="toggling"
      :aria-busy="toggling"
      @change="emit('toggle', todo.id)"
    />
    <div class="todo-item__content">
      <!-- An inline span, so that the strike of a done task follows each line of the title. -->
      <label class="todo-item__title" :for="`todo-${todo.id}`">
        <span class="todo-item__title-text">{{ todo.title }}</span>
      </label>
      <span v-if="showCategory && categoryName" class="todo-item__tag">{{ categoryName }}</span>
    </div>
    <!-- A column of its own, so that priorities line up whatever the length of the title. -->
    <span class="todo-priority todo-item__priority" :data-priority-id="todo.priorityId">
      {{ priorityLabel }}
    </span>
    <div class="todo-item__actions">
      <button
        class="todo-item__note"
        :class="{ 'todo-item__note--empty': !todo.note }"
        type="button"
        :aria-label="todo.note ? `Note for ${todo.title}` : `Add note to ${todo.title}`"
        :title="todo.note ? 'Show note' : 'Add note'"
        @click="emit('openNote', todo.id)"
      >
        <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
          <path
            d="M5 2.5h7l3.5 3.5v11.5h-10.5z M12 2.5v3.5h3.5 M7.5 10h5 M7.5 13h5"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linejoin="round"
          />
        </svg>
      </button>
      <div ref="menu" class="dropdown" @focusout="onFocusOut">
        <button
          ref="menuButton"
          class="todo-item__more"
          type="button"
          :aria-label="`Actions for ${todo.title}`"
          title="More actions"
          :aria-expanded="open"
          :aria-controls="open ? panelId : undefined"
          @click="toggle"
        >
          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
            <circle cx="5" cy="12" r="1.75" />
            <circle cx="12" cy="12" r="1.75" />
            <circle cx="19" cy="12" r="1.75" />
          </svg>
        </button>
        <div v-if="open" :id="panelId" class="dropdown__panel" tabindex="-1">
          <p class="dropdown__note dropdown__note--header">
            Created <time :datetime="todo.createdAt">{{ formatTodoDate(todo.createdAt) }}</time>
          </p>
          <div class="dropdown__field">
            <label :for="`category-${todo.id}`">
              Category<span class="sr-only"> for {{ todo.title }}</span>
            </label>
            <select
              :id="`category-${todo.id}`"
              class="select select--small"
              :value="todo.categoryId ?? ''"
              @change="changeCategory"
            >
              <option value="">Uncategorized</option>
              <option v-for="category in categories" :key="category.id" :value="category.id">
                {{ category.name }}
              </option>
            </select>
          </div>
          <button
            class="dropdown__item dropdown__item--danger"
            type="button"
            :aria-label="`Delete ${todo.title}`"
            @click="emit('remove', todo.id)"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  </li>
</template>
