<script setup lang="ts">
import { nextTick, ref, toRef, useTemplateRef, watch } from 'vue'
import { useCategoryForm } from '@/composables/useCategoryForm'
import { MAX_CATEGORY_NAME_LENGTH, type TodoCategory } from '@/types/category'

const props = defineProps<{
  categories: TodoCategory[]
  resetVersion?: number
}>()

const emit = defineEmits<{
  create: [name: string]
}>()

const { name, trimmedName, error, canSubmit } = useCategoryForm(toRef(props, 'categories'))
const open = ref(false)
const input = useTemplateRef('input')
const toggleButton = useTemplateRef('toggleButton')

async function show() {
  open.value = true
  await nextTick()
  input.value?.focus()
}

async function hide() {
  name.value = ''
  open.value = false
  await nextTick()
  toggleButton.value?.focus()
}

function submitCategory() {
  if (canSubmit.value) emit('create', trimmedName.value)
}

// The parent resets the form after it creates the category.
watch(() => props.resetVersion, hide)
</script>

<template>
  <button
    v-if="!open"
    ref="toggleButton"
    class="button button--ghost button--small sidebar__add"
    type="button"
    @click="show"
  >
    <svg
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      aria-hidden="true"
    >
      <path d="M12 5v14M5 12h14" />
    </svg>
    New category
  </button>
  <form v-else class="category-form" @submit.prevent="submitCategory" @keydown.esc.prevent="hide">
    <label class="category-form__label" for="new-category">New category</label>
    <input
      id="new-category"
      ref="input"
      v-model="name"
      class="todo-form__input"
      type="text"
      :maxlength="MAX_CATEGORY_NAME_LENGTH"
      placeholder="e.g. Work or Personal"
      autocomplete="off"
      :aria-invalid="error.length > 0"
      :aria-describedby="error ? 'category-error' : undefined"
    />
    <p v-if="error" id="category-error" class="category-form__error" role="status">
      {{ error }}
    </p>
    <div class="category-form__controls">
      <button class="button button--primary button--small" type="submit" :disabled="!canSubmit">
        Create category
      </button>
      <button class="button button--ghost button--small" type="button" @click="hide">Cancel</button>
    </div>
  </form>
</template>
