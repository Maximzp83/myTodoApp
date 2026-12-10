import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { loadTheme, saveTheme, Theme } from '@/services/themeStorage'

describe('themeStorage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('reports no choice when no saved theme exists', () => {
    expect(loadTheme()).toBeNull()
  })

  it('saves and loads the chosen theme', () => {
    expect(saveTheme(Theme.Dark)).toBe(true)
    expect(loadTheme()).toBe(Theme.Dark)

    expect(saveTheme(Theme.Light)).toBe(true)
    expect(loadTheme()).toBe(Theme.Light)
  })

  it('reports no choice for an unrecognised saved value', () => {
    localStorage.setItem('vue-ts-todo.theme', 'midnight')

    expect(loadTheme()).toBeNull()
  })

  it('reports no choice when storage cannot be read', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Storage unavailable')
    })

    expect(loadTheme()).toBeNull()
  })

  it('reports when storage cannot save the theme', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Storage unavailable')
    })

    expect(saveTheme(Theme.Dark)).toBe(false)
  })
})
