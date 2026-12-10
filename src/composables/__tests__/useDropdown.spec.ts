import { afterEach, describe, expect, it, vi } from 'vitest'
import { closesSelectList } from '@/composables/useDropdown'

// The event keeps its target after the dispatch.
function escapeFrom(target: Element) {
  const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
  target.dispatchEvent(event)
  return event
}

function selectWithOption() {
  const select = document.createElement('select')
  const option = document.createElement('option')
  select.append(option)
  document.body.append(select)
  return { select, option }
}

describe('closesSelectList', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    document.body.replaceChildren()
  })

  it('tells an Escape in the open list of a select from one that the page should handle', () => {
    const { select, option } = selectWithOption()
    const opened = vi.spyOn(HTMLSelectElement.prototype, 'matches').mockReturnValue(true)
    expect(closesSelectList(escapeFrom(option))).toBe(true)
    expect(opened).toHaveBeenCalledWith(':open')

    opened.mockReturnValue(false)
    expect(closesSelectList(escapeFrom(select))).toBe(false)

    const button = document.createElement('button')
    document.body.append(button)
    expect(closesSelectList(escapeFrom(button))).toBe(false)
  })

  it('leaves Escape to the page where the browser does not know :open', () => {
    const { option } = selectWithOption()
    vi.spyOn(HTMLSelectElement.prototype, 'matches').mockImplementation(() => {
      throw new DOMException("':open' is not a valid selector", 'SyntaxError')
    })
    expect(closesSelectList(escapeFrom(option))).toBe(false)
  })
})
