export const Theme = {
  Light: 'light',
  Dark: 'dark',
} as const

export type Theme = (typeof Theme)[keyof typeof Theme]

const STORAGE_KEY = 'vue-ts-todo.theme'

function isTheme(value: string | null): value is Theme {
  return value === Theme.Light || value === Theme.Dark
}

/** The theme the user picked, or null when they have not picked one. */
export function loadTheme(): Theme | null {
  try {
    const storedTheme = localStorage.getItem(STORAGE_KEY)

    return isTheme(storedTheme) ? storedTheme : null
  } catch {
    return null
  }
}

export function saveTheme(theme: Theme): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, theme)
    return true
  } catch {
    return false
  }
}
