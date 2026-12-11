import { describe, expect, it } from 'vitest'
import { formatNoteDateTime, formatShortNoteDate } from '@/types/note'

// Local times, so that the day and the year do not depend on the time zone of the test run.
const now = new Date(2026, 11, 10, 9, 30)

function at(year: number, month: number, day: number, hour = 12, minute = 0) {
  return new Date(year, month, day, hour, minute).toISOString()
}

describe('formatShortNoteDate', () => {
  it('gives the day and month in the current year', () => {
    expect(formatShortNoteDate(at(2026, 11, 10, 8), now, 'en-US')).toBe('Dec 10')
    expect(formatShortNoteDate(at(2026, 0, 1, 0, 5), now, 'en-US')).toBe('Jan 1')
  })

  it('adds the year to a date from an earlier year', () => {
    expect(formatShortNoteDate(at(2025, 11, 31, 23, 55), now, 'en-US')).toBe('Dec 31, 2025')
    expect(formatShortNoteDate(at(2019, 4, 3), now, 'en-US')).toBe('May 3, 2019')
  })
})

describe('formatNoteDateTime', () => {
  it('gives the date and the time', () => {
    // Recent ICU versions put a narrow no-break space before PM.
    expect(formatNoteDateTime(at(2026, 9, 14, 14, 35), 'en-US')).toMatch(/^Oct 14, 2026, 2:35\sPM$/)
  })
})
