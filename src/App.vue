<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import AccountMenu from '@/components/AccountMenu.vue'
import AuthPanel from '@/components/AuthPanel.vue'
import PasswordResetPanel from '@/components/PasswordResetPanel.vue'
import { useTheme } from '@/composables/useTheme'
import { useAccountNotes } from '@/composables/useAccountNotes'
import { useAccountTodos } from '@/composables/useAccountTodos'
import { useSectionRefresh } from '@/composables/useSectionRefresh'
import { useAuthStore } from '@/stores/auth'

const authStore = useAuthStore()
const { user } = storeToRefs(authStore)
const { theme, toggleTheme } = useTheme()
const { refreshing, refresh } = useSectionRefresh()
useAccountTodos(user)
useAccountNotes(user)
onMounted(() => {
  void authStore.initialize()
})
// The account's sections are shown once the session is restored, outside a password reset.
const workspaceUser = computed(() =>
  authStore.initialized && !authStore.passwordReset ? user.value : null,
)
const themeLabel = computed(() =>
  theme.value === 'light' ? 'Enable dark theme' : 'Enable light theme',
)
</script>

<template>
  <div class="app" :class="{ 'app--workspace': workspaceUser }">
    <header class="topbar">
      <div class="topbar__inner">
        <div class="topbar__brand">
          <!-- The favicon: a note with a check, in the accent color. -->
          <svg class="topbar__logo" viewBox="0 0 32 32" width="24" height="24" aria-hidden="true">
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
          <h1 class="topbar__title">Notivo</h1>
        </div>
        <nav v-if="workspaceUser" class="app-nav" aria-label="Sections">
          <RouterLink class="app-nav__link" to="/">
            <svg
              class="app-nav__icon"
              viewBox="0 0 24 24"
              width="22"
              height="22"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M6 3h8.5L19 7.5V21H6Z" />
              <path d="M14 3v5h5M9 12.5h7M9 16.5h5" />
            </svg>
            Notes
          </RouterLink>
          <RouterLink class="app-nav__link" to="/tasks">
            <svg
              class="app-nav__icon"
              viewBox="0 0 24 24"
              width="22"
              height="22"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <rect x="4" y="4" width="16" height="16" rx="3" />
              <path d="m8.5 12 2.5 2.5 4.5-5" />
            </svg>
            Tasks
          </RouterLink>
        </nav>
        <div class="topbar__actions">
          <button
            class="button button--ghost button--icon"
            type="button"
            :aria-label="themeLabel"
            :title="themeLabel"
            @click="toggleTheme"
          >
            <svg
              viewBox="0 0 24 24"
              width="20"
              height="20"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path
                v-if="theme === 'light'"
                d="M20.5 14.1A8.5 8.5 0 1 1 9.9 3.5a6.6 6.6 0 0 0 10.6 10.6Z"
              />
              <template v-else>
                <circle cx="12" cy="12" r="4" />
                <path
                  d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"
                />
              </template>
            </svg>
          </button>
          <AccountMenu
            v-if="workspaceUser"
            :email="workspaceUser.email"
            :busy="authStore.busy"
            :refresh-disabled="refreshing || authStore.busy"
            @refresh="refresh"
            @logout="authStore.logout"
          />
        </div>
      </div>
    </header>
    <main class="app-main">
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
      <RouterView v-else-if="workspaceUser" v-slot="{ Component }">
        <component
          :is="Component"
          :key="workspaceUser.id"
          :account-busy="authStore.busy"
          :auth-error="authStore.error"
        />
      </RouterView>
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
    </main>
  </div>
</template>
