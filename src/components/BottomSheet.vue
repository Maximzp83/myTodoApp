<script setup lang="ts">
import { useId, useTemplateRef, watch } from 'vue'
import { PHONE_MEDIA_QUERY, useMediaQuery } from '@/composables/useMediaQuery'

// On a phone the content opens as a sheet from the bottom of the screen; on larger
// screens it stays in place and open has no effect.
const props = defineProps<{ title: string; open: boolean }>()
const emit = defineEmits<{ close: [] }>()

const isPhone = useMediaQuery(PHONE_MEDIA_QUERY)
const titleId = useId()
const dialog = useTemplateRef('dialog')
const body = useTemplateRef('body')

watch([dialog, () => props.open], ([element, open]) => {
  if (!element) return
  if (open && !element.open) {
    element.showModal()
    // The first control of the content, rather than the Close button.
    body.value?.querySelector<HTMLElement>('input, select, textarea, button')?.focus()
  } else if (!open && element.open) {
    element.close()
  }
})

// A click on the dimmed backdrop reaches the dialog itself.
function closeOnBackdrop(event: MouseEvent) {
  if (event.target === event.currentTarget) emit('close')
}
</script>

<template>
  <slot v-if="!isPhone" />
  <dialog
    v-else
    ref="dialog"
    class="sheet"
    :aria-labelledby="titleId"
    @close="emit('close')"
    @click="closeOnBackdrop"
  >
    <div class="sheet__header">
      <h2 :id="titleId" class="sheet__title">{{ title }}</h2>
      <button
        class="button button--ghost button--icon"
        type="button"
        aria-label="Close"
        @click="emit('close')"
      >
        <svg
          viewBox="0 0 24 24"
          width="20"
          height="20"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          aria-hidden="true"
        >
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      </button>
    </div>
    <div ref="body" class="sheet__body">
      <slot />
    </div>
  </dialog>
</template>
