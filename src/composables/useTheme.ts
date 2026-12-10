import { computed, ref, watchEffect } from 'vue'
import { useMediaQuery } from '@/composables/useMediaQuery'
import { loadTheme, saveTheme, Theme } from '@/services/themeStorage'

// Follows the system color scheme until the user picks a theme.
export function useTheme() {
  const pickedTheme = ref(loadTheme())
  const systemPrefersDark = useMediaQuery('(prefers-color-scheme: dark)')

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
