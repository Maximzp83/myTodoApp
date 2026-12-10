<script setup lang="ts">
defineProps<{ title: string; hint: string; action: string }>()
const emit = defineEmits<{ action: [] }>()
</script>

<template>
  <div class="empty-state">
    <span class="empty-state__icon" aria-hidden="true"><slot name="icon" /></span>
    <p class="empty-state__title">{{ title }}</p>
    <p class="empty-state__hint">{{ hint }}</p>
    <button class="button button--secondary button--small" type="button" @click="emit('action')">
      {{ action }}
    </button>
  </div>
</template>
