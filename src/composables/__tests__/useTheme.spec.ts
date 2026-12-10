import { effectScope, nextTick } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useTheme } from '@/composables/useTheme'
import { loadTheme, Theme } from '@/services/themeStorage'

type ChangeListener = (event: Pick<MediaQueryListEvent, 'matches'>) => void

// jsdom has no matchMedia: a stand-in for the system color scheme that can be switched.
function stubSystemScheme(prefersDark: boolean) {
  const listeners = new Set<ChangeListener>()
  vi.stubGlobal('matchMedia', () => ({
    matches: prefersDark,
    addEventListener: (_type: 'change', listener: ChangeListener) => listeners.add(listener),
    removeEventListener: (_type: 'change', listener: ChangeListener) => listeners.delete(listener),
  }))
  return {
    switchTo(dark: boolean) {
      listeners.forEach((listener) => listener({ matches: dark }))
    },
  }
}

function mountTheme() {
  const scope = effectScope()
  const result = scope.run(useTheme)
  if (!result) throw new Error('useTheme did not run')
  return { ...result, stop: () => scope.stop() }
}

describe('useTheme', () => {
  beforeEach(() => {
    localStorage.clear()
    delete document.documentElement.dataset.theme
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('uses the system color scheme when no theme was picked', () => {
    stubSystemScheme(true)
    const { theme, stop } = mountTheme()

    expect(theme.value).toBe(Theme.Dark)
    expect(document.documentElement.dataset.theme).toBe(Theme.Dark)
    expect(loadTheme()).toBeNull()
    stop()
  })

  it('follows changes of the system color scheme until a theme is picked', async () => {
    const system = stubSystemScheme(false)
    const { theme, stop } = mountTheme()

    system.switchTo(true)
    await nextTick()

    expect(theme.value).toBe(Theme.Dark)
    expect(document.documentElement.dataset.theme).toBe(Theme.Dark)
    stop()
  })

  it('prefers the picked theme over the system color scheme', () => {
    localStorage.setItem('vue-ts-todo.theme', Theme.Light)
    stubSystemScheme(true)
    const { theme, stop } = mountTheme()

    expect(theme.value).toBe(Theme.Light)
    expect(document.documentElement.dataset.theme).toBe(Theme.Light)
    stop()
  })

  it('saves the toggled theme and stops following the system', async () => {
    const system = stubSystemScheme(false)
    const { theme, toggleTheme, stop } = mountTheme()

    toggleTheme()
    await nextTick()
    expect(theme.value).toBe(Theme.Dark)
    expect(document.documentElement.dataset.theme).toBe(Theme.Dark)
    expect(loadTheme()).toBe(Theme.Dark)

    system.switchTo(false)
    await nextTick()
    expect(theme.value).toBe(Theme.Dark)
    stop()
  })
})
