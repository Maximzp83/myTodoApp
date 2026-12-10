import { computed, onScopeDispose, ref, watchEffect } from 'vue'
import { loadTheme, saveTheme, Theme } from '@/services/themeStorage'

const DARK_SCHEME_QUERY = '(prefers-color-scheme: dark)'

// Follows the system color scheme until the user picks a theme.
export function useTheme() {
  const pickedTheme = ref(loadTheme())
  const darkScheme = window.matchMedia(DARK_SCHEME_QUERY)
  const systemPrefersDark = ref(darkScheme.matches)

  function updateSystemTheme(event: MediaQueryListEvent) {
    systemPrefersDark.value = event.matches
  }

  darkScheme.addEventListener('change', updateSystemTheme)
  onScopeDispose(() => darkScheme.removeEventListener('change', updateSystemTheme))

  const theme = computed(
    () => pickedTheme.value ?? (systemPrefersDark.value ? Theme.Dark : Theme.Light),
  )

  watchEffect(() => {
    document.documentElement.dataset.theme = theme.value
  })

  function toggleTheme() {
    pickedTheme.value = theme.value === Theme.Light ? Theme.Dark : Theme.Light
    saveTheme(pickedTheme.value)
  }

  return { theme, toggleTheme }
}
