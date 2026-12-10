<script setup lang="ts">
import { computed, useId, useTemplateRef } from 'vue'
import { useDropdown } from '@/composables/useDropdown'

const props = defineProps<{ email: string; busy: boolean; refreshDisabled: boolean }>()
const emit = defineEmits<{ refresh: []; logout: [] }>()
const panelId = useId()
const root = useTemplateRef('root')
const trigger = useTemplateRef('trigger')
const { open, toggle, close, onFocusOut } = useDropdown(root, trigger)
const initial = computed(() => props.email.charAt(0).toUpperCase())

function refresh() {
  emit('refresh')
  close(true)
}
</script>

<template>
  <div ref="root" class="account-menu" @focusout="onFocusOut">
    <button
      ref="trigger"
      class="account-menu__button"
      type="button"
      aria-label="Account"
      :aria-expanded="open"
      :aria-controls="panelId"
      @click="toggle"
    >
      <span aria-hidden="true">{{ initial }}</span>
    </button>
    <!-- tabindex lets a click on the email keep focus inside, so the panel stays open. -->
    <div v-show="open" :id="panelId" class="account-menu__panel" tabindex="-1">
      <p class="account-menu__email">{{ email }}</p>
      <button class="account-menu__item" type="button" :disabled="refreshDisabled" @click="refresh">
        Refresh
      </button>
      <button class="account-menu__item" type="button" :disabled="busy" @click="emit('logout')">
        {{ busy ? 'Signing out…' : 'Sign out' }}
      </button>
    </div>
  </div>
</template>
