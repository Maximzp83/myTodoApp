<script setup lang="ts">
// Stands in for a list until its first load: an empty state then would say there is nothing.
defineProps<{ label: string }>()
</script>

<template>
  <div class="loading-state" role="status">
    <span class="loading-state__spinner" aria-hidden="true" />
    <p class="loading-state__label">{{ label }}</p>
  </div>
</template>
