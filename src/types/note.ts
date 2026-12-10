export const MAX_NOTE_TITLE_LENGTH = 120
export const MAX_NOTE_CONTENT_LENGTH = 10000
export const MAX_NOTE_TAB_NAME_LENGTH = 50
export const DEFAULT_NOTE_TAB_NAME = 'General'

export interface NoteTab {
  id: string
  name: string
}

// null is the built-in General tab, which cannot be renamed or deleted.
export type NoteTabId = string | null

export interface Note {
  id: string
  tabId: NoteTabId
  title: string
  content: string
  createdAt: string
  // The account's own order of notes: a smaller position comes first.
  position: number
}

// The same order the database uses: position, then newest first.
export function compareNoteOrder(a: Note, b: Note) {
  return (
    a.position - b.position ||
    Date.parse(b.createdAt) - Date.parse(a.createdAt) ||
    b.id.localeCompare(a.id)
  )
}

export interface NoteDraft {
  tabId: NoteTabId
  title: string
  content: string
}

const noteDateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' })

export function formatNoteDate(createdAt: string) {
  return noteDateFormat.format(new Date(createdAt))
}

const DAY_MS = 24 * 60 * 60 * 1000

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
}

// Counts calendar days in local time: "today", "yesterday", "3 days ago", "last week",
// "2 months ago", "last year".
export function formatRelativeNoteDate(createdAt: string, now = new Date(), locale?: string) {
  const format = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })
  const days = Math.max(0, Math.round((startOfDay(now) - startOfDay(new Date(createdAt))) / DAY_MS))
  if (days < 7) return format.format(-days, 'day')
  if (days < 30) return format.format(-Math.floor(days / 7), 'week')
  if (days < 365) return format.format(-Math.floor(days / 30), 'month')
  return format.format(-Math.floor(days / 365), 'year')
}

// How the notes of a tab are shown; the choice is remembered on the device.
export const NoteView = {
  List: 'list',
  Cards: 'cards',
} as const

export type NoteView = (typeof NoteView)[keyof typeof NoteView]
