<script setup lang="ts">
import { nextTick, ref, useTemplateRef } from 'vue'
import EmptyState from '@/components/EmptyState.vue'
import { useDragReorder } from '@/composables/useDragReorder'
import { formatNoteDateTime, formatShortNoteDate, NoteView, type Note } from '@/types/note'

const props = defineProps<{
  notes: Note[]
  idPrefix: string
  view: NoteView
  // Without previews each note shows its title and date only.
  showPreviews: boolean
}>()
const emit = defineEmits<{
  open: [id: string]
  reorder: [id: string, afterId: string | null]
  create: []
}>()

const list = useTemplateRef<HTMLElement>('list')
const announcement = ref('')
const { draggingId, offset, dropTarget, start, move, finish, cancel } = useDragReorder(
  list,
  (id, index) => void moveTo(id, index),
)

function noteTitle(note: Note) {
  return note.title || 'Untitled note'
}

// The start of the content as one paragraph; CSS shows the first lines of it.
function notePreview(note: Note) {
  if (!props.showPreviews) return ''
  return note.content.replace(/\s+/g, ' ').trim().slice(0, 240)
}

// The button is named by the title alone; the preview and the date describe it.
function noteDescription(note: Note) {
  const ids = [`${props.idPrefix}-${note.id}-date`]
  if (notePreview(note)) ids.unshift(`${props.idPrefix}-${note.id}-preview`)
  return ids.join(' ')
}

// Moves a note to the given index of this list; the note then follows the one before it.
async function moveTo(id: string, index: number, focusId?: string) {
  const others = props.notes.filter((note) => note.id !== id)
  const from = props.notes.findIndex((note) => note.id === id)
  if (from === -1 || index === from || index < 0 || index > others.length) return
  emit('reorder', id, others[index - 1]?.id ?? null)
  await nextTick()
  const position = props.notes.findIndex((note) => note.id === id)
  const note = props.notes[position]
  if (note && position === index)
    announcement.value = `Moved ${noteTitle(note)} to position ${index + 1} of ${props.notes.length}.`
  // The moved row is re-inserted into the list, which takes focus away from its button.
  if (focusId) document.getElementById(focusId)?.focus()
}
</script>

<template>
  <ul
    v-if="notes.length > 0"
    ref="list"
    class="note-list"
    :class="{
      'note-list--cards': view === NoteView.Cards,
      'note-list--no-previews': !showPreviews,
    }"
    aria-label="Notes"
  >
    <li
      v-for="(note, index) in notes"
      :key="note.id"
      class="note-list__row"
      :class="{
        'note-list__row--dragging': draggingId === note.id,
        'note-list__row--drop-before': dropTarget?.id === note.id && dropTarget.edge === 'before',
        'note-list__row--drop-after': dropTarget?.id === note.id && dropTarget.edge === 'after',
      }"
      :style="
        draggingId === note.id
          ? { transform: `translate(${offset.x}px, ${offset.y}px)` }
          : undefined
      "
      :data-reorder-id="note.id"
    >
      <span
        class="note-list__handle"
        title="Drag to reorder"
        aria-hidden="true"
        @pointerdown="start($event, note.id)"
        @pointermove="move"
        @pointerup="finish"
        @pointercancel="cancel"
      >
        <svg viewBox="0 0 12 20" width="12" height="20" fill="currentColor">
          <circle cx="3" cy="4" r="1.6" />
          <circle cx="9" cy="4" r="1.6" />
          <circle cx="3" cy="10" r="1.6" />
          <circle cx="9" cy="10" r="1.6" />
          <circle cx="3" cy="16" r="1.6" />
          <circle cx="9" cy="16" r="1.6" />
        </svg>
      </span>
      <button
        :id="`${idPrefix}-${note.id}`"
        class="note-list__item"
        type="button"
        :aria-labelledby="`${idPrefix}-${note.id}-title`"
        :aria-describedby="noteDescription(note)"
        @click="emit('open', note.id)"
      >
        <span
          :id="`${idPrefix}-${note.id}-title`"
          class="note-list__title"
          :class="{ 'note-list__title--empty': !note.title }"
        >
          {{ noteTitle(note) }}
        </span>
        <span
          v-if="notePreview(note)"
          :id="`${idPrefix}-${note.id}-preview`"
          class="note-list__preview"
        >
          {{ notePreview(note) }}
        </span>
        <time
          :id="`${idPrefix}-${note.id}-date`"
          class="note-list__date"
          :datetime="note.createdAt"
          :title="formatNoteDateTime(note.createdAt)"
        >
          {{ formatShortNoteDate(note.createdAt) }}
        </time>
      </button>
      <!-- For keyboard and screen reader users; visible only while one of them has focus. -->
      <div class="note-list__move">
        <button
          :id="`${idPrefix}-${note.id}-up`"
          class="button button--ghost"
          type="button"
          :aria-label="`Move up: ${noteTitle(note)}`"
          :aria-disabled="index === 0"
          @click="moveTo(note.id, index - 1, `${idPrefix}-${note.id}-up`)"
        >
          Move up
        </button>
        <button
          :id="`${idPrefix}-${note.id}-down`"
          class="button button--ghost"
          type="button"
          :aria-label="`Move down: ${noteTitle(note)}`"
          :aria-disabled="index === notes.length - 1"
          @click="moveTo(note.id, index + 1, `${idPrefix}-${note.id}-down`)"
        >
          Move down
        </button>
      </div>
    </li>
  </ul>
  <EmptyState
    v-else
    title="No notes in this tab yet."
    hint="Keep ideas, lists and plans here, and drag them into the order you need."
    action="Write a note"
    @action="emit('create')"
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
        <path d="M6 3h8.5L19 7.5V21H6Z" />
        <path d="M14 3v5h5M9 12.5h7M9 16.5h5" />
      </svg>
    </template>
  </EmptyState>
  <p class="sr-only" aria-live="polite">{{ announcement }}</p>
</template>
