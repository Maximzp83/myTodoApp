<script setup lang="ts">
// The mark of Notivo, the same as its favicon: a note with a check, in the current text color.
const { size = 24 } = defineProps<{ size?: number }>()
</script>

<template>
  <svg viewBox="0 0 32 32" :width="size" :height="size" aria-hidden="true">
    <rect width="32" height="32" rx="8" fill="currentColor" />
    <path
      d="M9.5 6H19l5 5v14a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 8 25V7.5A1.5 1.5 0 0 1 9.5 6z"
      fill="#fff"
    />
    <path d="M19 6v5h5z" fill="#c7d2fe" />
    <path
      d="M11.5 18.5l3 3 6-6.5"
      fill="none"
      stroke="currentColor"
      stroke-width="3.2"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>
</template>
