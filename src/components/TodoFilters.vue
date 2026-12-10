<script setup lang="ts">
import { computed, useId, useTemplateRef } from 'vue'
import { useDropdown } from '@/composables/useDropdown'
import { prioritiesList, TodoFilter, type TodoPriorityId } from '@/types/todo'

const props = defineProps<{
  modelValue: TodoFilter
  priorityId: TodoPriorityId | null
  // In the phone's filter sheet the priorities are buttons in place, not a menu.
  inSheet?: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [filter: TodoFilter]
  'update:priorityId': [priorityId: TodoPriorityId | null]
}>()

const filterLabels = {
  [TodoFilter.All]: 'All',
  [TodoFilter.Active]: 'Active',
  [TodoFilter.Completed]: 'Completed',
} satisfies Record<TodoFilter, string>
const filters = Object.values(TodoFilter).map((value) => ({
  value,
  label: filterLabels[value],
}))

const priorityPanelId = useId()
const priorityMenu = useTemplateRef('priorityMenu')
const priorityButton = useTemplateRef('priorityButton')
const priorityDropdown = useDropdown(priorityMenu, priorityButton)
const selectedPriority = computed(() =>
  prioritiesList.find((priority) => priority.id === props.priorityId),
)

function choosePriority(priorityId: TodoPriorityId | null) {
  emit('update:priorityId', priorityId)
  priorityDropdown.close(true)
}
</script>

<template>
  <div class="todo-filters" :class="{ 'todo-filters--sheet': inSheet }">
    <p v-if="inSheet" class="todo-filters__label" aria-hidden="true">Status</p>
    <div class="todo-filter-group" role="group" aria-label="Filter Todos by status">
      <button
        v-for="option in filters"
        :key="option.value"
        class="todo-filter"
        :class="{ 'todo-filter--selected': modelValue === option.value }"
        type="button"
        :aria-pressed="modelValue === option.value"
        @click="emit('update:modelValue', option.value)"
      >
        {{ option.label }}
      </button>
    </div>

    <template v-if="inSheet">
      <p class="todo-filters__label" aria-hidden="true">Priority</p>
      <div class="todo-filter-group" role="group" aria-label="Filter Todos by priority">
        <button
          class="todo-filter"
          :class="{ 'todo-filter--selected': priorityId === null }"
          type="button"
          :aria-pressed="priorityId === null"
          @click="emit('update:priorityId', null)"
        >
          All priorities
        </button>
        <button
          v-for="priority in prioritiesList"
          :key="priority.id"
          class="todo-filter"
          :class="{ 'todo-filter--selected': priorityId === priority.id }"
          type="button"
          :aria-pressed="priorityId === priority.id"
          @click="emit('update:priorityId', priority.id)"
        >
          <span class="todo-priority" :data-priority-id="priority.id">{{ priority.label }}</span>
        </button>
      </div>
    </template>
    <div v-else ref="priorityMenu" class="dropdown" @focusout="priorityDropdown.onFocusOut">
      <button
        ref="priorityButton"
        class="todo-filter todo-filter--menu"
        :class="{ 'todo-filter--selected': selectedPriority }"
        type="button"
        :aria-expanded="priorityDropdown.open.value"
        :aria-controls="priorityDropdown.open.value ? priorityPanelId : undefined"
        @click="priorityDropdown.toggle"
      >
        Priority
        <span v-if="selectedPriority" class="todo-filter__value">{{ selectedPriority.label }}</span>
        <svg
          viewBox="0 0 24 24"
          width="14"
          height="14"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      <div
        v-if="priorityDropdown.open.value"
        :id="priorityPanelId"
        class="dropdown__panel dropdown__panel--start"
        role="group"
        aria-label="Filter Todos by priority"
        tabindex="-1"
      >
        <button
          class="dropdown__item"
          type="button"
          :aria-pressed="priorityId === null"
          @click="choosePriority(null)"
        >
          All priorities
        </button>
        <button
          v-for="priority in prioritiesList"
          :key="priority.id"
          class="dropdown__item"
          type="button"
          :aria-pressed="priorityId === priority.id"
          @click="choosePriority(priority.id)"
        >
          <span class="todo-priority" :data-priority-id="priority.id">{{ priority.label }}</span>
        </button>
      </div>
    </div>
  </div>
</template>
