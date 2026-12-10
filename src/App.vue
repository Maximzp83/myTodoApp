<script setup lang="ts">
import { onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import AuthPanel from '@/components/AuthPanel.vue'
import PasswordResetPanel from '@/components/PasswordResetPanel.vue'
import { useTheme } from '@/composables/useTheme'
import { useAccountNotes } from '@/composables/useAccountNotes'
import { useAccountTodos } from '@/composables/useAccountTodos'
import { useAuthStore } from '@/stores/auth'

const authStore = useAuthStore()
const { user } = storeToRefs(authStore)
const { theme, toggleTheme } = useTheme()
useAccountTodos(user)
useAccountNotes(user)
onMounted(() => {
  void authStore.initialize()
})
</script>

<template>
  <main class="app-shell">
    <section class="todo-card" aria-labelledby="todo-heading">
      <header class="todo-header">
        <div class="todo-header__top">
          <h1 id="todo-heading">Notivo</h1>
          <button
            class="button button--secondary button--small"
            type="button"
            :aria-label="theme === 'light' ? 'Enable dark theme' : 'Enable light theme'"
            @click="toggleTheme"
          >
            {{ theme === 'light' ? 'Dark theme' : 'Light theme' }}
          </button>
        </div>
        <p class="todo-header__intro">A simple place to capture tasks and keep moving.</p>
      </header>
      <p v-if="!authStore.initialized" class="account-message" role="status">
        Restoring your session…
      </p>
      <PasswordResetPanel
        v-else-if="authStore.passwordReset"
        :busy="authStore.busy"
        :email="authStore.passwordReset.email"
        :error="authStore.error"
        @submit="authStore.resetPassword"
        @dismiss="authStore.dismissPasswordReset"
      />
      <template v-else-if="user">
        <nav class="app-nav" aria-label="Sections">
          <RouterLink class="app-nav__link" to="/">Notes</RouterLink>
          <RouterLink class="app-nav__link" to="/tasks">Tasks</RouterLink>
        </nav>
        <RouterView v-slot="{ Component }">
          <component
            :is="Component"
            :key="user.id"
            :user="user"
            :account-busy="authStore.busy"
            :auth-error="authStore.error"
            @logout="authStore.logout"
          />
        </RouterView>
      </template>
      <AuthPanel
        v-else
        :busy="authStore.busy"
        :configured="authStore.configured"
        :can-reset-password="authStore.canResetPassword"
        :error="authStore.error"
        :notice="authStore.notice"
        @submit="authStore.authenticate"
        @request-reset="authStore.requestPasswordReset"
      />
    </section>
  </main>
</template>
