import { describe, expect, it } from 'vitest'
import { formatRelativeNoteDate } from '@/types/note'

// Local times, so that calendar days do not depend on the time zone of the test run.
const now = new Date(2026, 11, 10, 9, 30)

function ago(days: number, hour = 12) {
  return new Date(2026, 11, 10 - days, hour).toISOString()
}

describe('formatRelativeNoteDate', () => {
  it('counts calendar days in the first week', () => {
    expect(formatRelativeNoteDate(ago(0, 8), now, 'en')).toBe('today')
    expect(formatRelativeNoteDate(ago(1, 23), now, 'en')).toBe('yesterday')
    expect(formatRelativeNoteDate(ago(6), now, 'en')).toBe('6 days ago')
  })

  it('switches to weeks, months, and years', () => {
    expect(formatRelativeNoteDate(ago(7), now, 'en')).toBe('last week')
    expect(formatRelativeNoteDate(ago(20), now, 'en')).toBe('2 weeks ago')
    expect(formatRelativeNoteDate(ago(45), now, 'en')).toBe('last month')
    expect(formatRelativeNoteDate(ago(200), now, 'en')).toBe('6 months ago')
    expect(formatRelativeNoteDate(ago(800), now, 'en')).toBe('2 years ago')
  })

  it('treats a date from a clock that runs ahead as today', () => {
    expect(formatRelativeNoteDate(ago(-1), now, 'en')).toBe('today')
  })
})
