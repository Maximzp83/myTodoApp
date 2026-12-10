<script setup lang="ts">
import { computed, nextTick, ref, toRef, useId, useTemplateRef, watch } from 'vue'
import { useCategoryForm } from '@/composables/useCategoryForm'
import { DEFAULT_NOTE_TAB_NAME, MAX_NOTE_TAB_NAME_LENGTH, type NoteTab } from '@/types/note'

const props = defineProps<{
  tab: NoteTab
  tabs: NoteTab[]
  busy: boolean
  resetVersion: number
}>()
const emit = defineEmits<{
  rename: [id: string, name: string]
  remove: [id: string]
  close: []
}>()
const mode = ref<'view' | 'edit' | 'delete'>('view')
const id = useId()
const editingId = computed(() => props.tab.id)
const { name, trimmedName, error, canSubmit } = useCategoryForm(toRef(props, 'tabs'), editingId, {
  maxLength: MAX_NOTE_TAB_NAME_LENGTH,
  duplicateMessage: 'A tab with this name already exists.',
  reservedNames: [DEFAULT_NOTE_TAB_NAME],
})
const hasChanged = computed(() => trimmedName.value !== props.tab.name)
const nameInput = useTemplateRef<HTMLInputElement>('nameInput')
const editButton = useTemplateRef<HTMLButtonElement>('editButton')
const deleteButton = useTemplateRef<HTMLButtonElement>('deleteButton')
const cancelButton = useTemplateRef<HTMLButtonElement>('cancelButton')

async function startEdit() {
  name.value = props.tab.name
  mode.value = 'edit'
  await nextTick()
  nameInput.value?.focus()
  nameInput.value?.select()
}

async function startDelete() {
  mode.value = 'delete'
  await nextTick()
  cancelButton.value?.focus()
}

async function cancel() {
  const previous = mode.value
  mode.value = 'view'
  await nextTick()
  if (previous === 'delete') deleteButton.value?.focus()
  else editButton.value?.focus()
}

function submit() {
  if (!props.busy && canSubmit.value && hasChanged.value)
    emit('rename', props.tab.id, trimmedName.value)
}

watch(() => props.resetVersion, cancel)
</script>

<template>
  <div class="category-actions" @keydown.esc.prevent="mode === 'view' && !busy && emit('close')">
    <div v-if="mode === 'view'" class="category-actions__buttons">
      <button
        ref="editButton"
        class="button button--secondary button--small"
        type="button"
        :disabled="busy"
        @click="startEdit"
      >
        Edit tab
      </button>
      <button
        ref="deleteButton"
        class="button button--danger button--small"
        type="button"
        :disabled="busy"
        @click="startDelete"
      >
        Delete tab
      </button>
    </div>
    <form
      v-else-if="mode === 'edit'"
      @submit.prevent="submit"
      @keydown.esc.stop.prevent="!busy && cancel()"
    >
      <label class="category-form__label" :for="`${id}-name`">Tab name</label>
      <input
        :id="`${id}-name`"
        ref="nameInput"
        v-model="name"
        class="todo-form__input"
        type="text"
        :maxlength="MAX_NOTE_TAB_NAME_LENGTH"
        :disabled="busy"
        required
        :aria-invalid="error.length > 0"
        :aria-describedby="error ? `${id}-error` : undefined"
      />
      <p v-if="error" :id="`${id}-error`" class="category-form__error" role="status">{{ error }}</p>
      <div class="category-actions__buttons">
        <button
          class="button button--primary button--small"
          type="submit"
          :disabled="busy || !canSubmit || !hasChanged"
        >
          Save tab
        </button>
        <button
          class="button button--ghost button--small"
          type="button"
          :disabled="busy"
          @click="cancel"
        >
          Cancel
        </button>
      </div>
    </form>
    <div
      v-else
      class="category-actions__confirmation"
      @keydown.esc.stop.prevent="!busy && cancel()"
    >
      <p>Delete “{{ tab.name }}”? Its notes will move to {{ DEFAULT_NOTE_TAB_NAME }}.</p>
      <div class="category-actions__buttons">
        <button
          class="button button--danger button--small"
          type="button"
          :disabled="busy"
          @click="emit('remove', tab.id)"
        >
          Confirm delete tab
        </button>
        <button
          ref="cancelButton"
          class="button button--ghost button--small"
          type="button"
          :disabled="busy"
          @click="cancel"
        >
          Cancel
        </button>
      </div>
    </div>
  </div>
</template>
