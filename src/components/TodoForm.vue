<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { TodoCategory } from '@/types/category'
import { prioritiesList, TodoPriorityId } from '@/types/todo'

const props = defineProps<{
  categories: TodoCategory[]
  defaultCategoryId: string | null
  // On All tasks the form offers a category; on a category tab the task goes to that tab.
  chooseCategory: boolean
  resetVersion?: number
}>()

const emit = defineEmits<{
  add: [title: string, priorityId: TodoPriorityId, categoryId: string | null]
}>()

const title = ref('')
const priorityId = ref<TodoPriorityId>(TodoPriorityId.Normal)
const categoryId = ref(props.defaultCategoryId)
const canSubmit = computed(() => title.value.trim().length > 0)

// A new tab starts from its own category, also when only chooseCategory changes:
// All tasks and Uncategorized both have null.
watch([() => props.defaultCategoryId, () => props.chooseCategory], () => {
  categoryId.value = props.defaultCategoryId
})

function submitTodo() {
  if (!canSubmit.value) {
    return
  }

  // Without the select, the task goes to the category of the tab.
  const category = props.chooseCategory ? categoryId.value : props.defaultCategoryId
  emit('add', title.value, priorityId.value, category)
}

watch(
  () => props.resetVersion,
  () => {
    title.value = ''
    priorityId.value = TodoPriorityId.Normal
    categoryId.value = props.defaultCategoryId
  },
)
</script>

<template>
  <form class="todo-form" @submit.prevent="submitTodo">
    <svg
      class="todo-form__icon"
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      aria-hidden="true"
    >
      <path d="M12 5v14M5 12h14" />
    </svg>
    <label class="sr-only" for="new-todo">New Todo</label>
    <input
      id="new-todo"
      v-model="title"
      class="todo-form__title"
      type="text"
      maxlength="120"
      placeholder="Add a task…"
      autocomplete="off"
    />
    <span v-if="chooseCategory" class="todo-form__choice">
      <svg
        viewBox="0 0 24 24"
        width="14"
        height="14"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path
          d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2.5h7a2 2 0 0 1 2 2v7.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2Z"
        />
      </svg>
      <label class="sr-only" for="todo-category">Category</label>
      <select id="todo-category" v-model="categoryId" class="select select--small">
        <option :value="null">Uncategorized</option>
        <option v-for="category in categories" :key="category.id" :value="category.id">
          {{ category.name }}
        </option>
      </select>
    </span>
    <span class="todo-form__choice">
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
        <path d="M5 21V4.5M5 4.5h11.5l-2 4 2 4H5" />
      </svg>
      <label class="sr-only" for="todo-priority">Priority</label>
      <select id="todo-priority" v-model.number="priorityId" class="select select--small">
        <option
          v-for="option in prioritiesList"
          :key="option.id"
          :value="option.id"
          v-text="option.label"
        />
      </select>
    </span>
    <button class="button button--primary button--small" type="submit" :disabled="!canSubmit">
      Add Todo
    </button>
  </form>
</template>
