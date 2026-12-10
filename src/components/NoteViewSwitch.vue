<script setup lang="ts">
import { NoteView } from '@/types/note'

const view = defineModel<NoteView>({ required: true })
// Whether the notes show the start of their text, in either view.
const previews = defineModel<boolean>('previews', { required: true })
</script>

<template>
  <div class="view-switch" role="group" aria-label="Notes view">
    <button
      class="view-switch__option"
      type="button"
      :aria-pressed="view === NoteView.List"
      @click="view = NoteView.List"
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
        <path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" />
      </svg>
      <span class="view-switch__label">List</span>
    </button>
    <button
      class="view-switch__option"
      type="button"
      :aria-pressed="view === NoteView.Cards"
      @click="view = NoteView.Cards"
    >
      <svg
        viewBox="0 0 24 24"
        width="16"
        height="16"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" />
        <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
        <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" />
        <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" />
      </svg>
      <span class="view-switch__label">Cards</span>
    </button>
    <span class="view-switch__divider" aria-hidden="true" />
    <button
      class="view-switch__option"
      type="button"
      :aria-pressed="previews"
      title="Show the start of each note"
      @click="previews = !previews"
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
        <path d="M4 6h16M4 12h16M4 18h10" />
      </svg>
      <span class="view-switch__label">Previews</span>
    </button>
  </div>
</template>
