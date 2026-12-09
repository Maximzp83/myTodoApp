<script setup lang="ts">
import { ref } from 'vue'

// Shown when the app opens from a password reset link.
defineProps<{ busy: boolean; email: string; error: string }>()
const emit = defineEmits<{ submit: [password: string]; dismiss: [] }>()
const password = ref('')
</script>

<template>
  <section class="auth-panel" aria-labelledby="reset-heading">
    <h2 id="reset-heading">Set a new password</h2>
    <p class="auth-panel__intro">
      For {{ email }}. Saving it signs you in here and signs you out on your other devices.
    </p>
    <form class="auth-form" @submit.prevent="emit('submit', password)">
      <fieldset class="auth-form__fields" :disabled="busy">
        <!-- Lets password managers save the new password for the right account. -->
        <input type="email" autocomplete="username" :value="email" hidden readonly />
        <label for="new-password">New password</label>
        <input
          id="new-password"
          v-model="password"
          class="todo-form__input"
          type="password"
          autocomplete="new-password"
          minlength="8"
          required
          aria-describedby="new-password-hint"
        />
        <p id="new-password-hint" class="auth-panel__intro">Use at least 8 characters.</p>
        <button class="button button--primary" type="submit">
          {{ busy ? 'Please wait…' : 'Save password' }}
        </button>
      </fieldset>
    </form>
    <button class="auth-panel__link" type="button" :disabled="busy" @click="emit('dismiss')">
      Cancel
    </button>
    <p v-if="error" class="account-message account-message--error" role="alert">{{ error }}</p>
  </section>
</template>
