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

// Built once per locale and options: a list formats a date for every note on each render.
const dateFormats = new Map<string, Intl.DateTimeFormat>()

function dateFormat(locale: string | undefined, options: Intl.DateTimeFormatOptions) {
  const key = JSON.stringify([locale, options])
  let format = dateFormats.get(key)
  if (!format) {
    format = new Intl.DateTimeFormat(locale, options)
    dateFormats.set(key, format)
  }
  return format
}

// In the list: the day and month, with the year when it is not the current one, in local time.
export function formatShortNoteDate(createdAt: string, now = new Date(), locale?: string) {
  const date = new Date(createdAt)
  const options: Intl.DateTimeFormatOptions =
    date.getFullYear() === now.getFullYear()
      ? { month: 'short', day: 'numeric' }
      : { dateStyle: 'medium' }
  return dateFormat(locale, options).format(date)
}

// The date and the time, shown when the pointer rests on the date in the list.
export function formatNoteDateTime(createdAt: string, locale?: string) {
  return dateFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(createdAt))
}

// How the notes of a tab are shown; the choice is remembered on the device.
export const NoteView = {
  List: 'list',
  Cards: 'cards',
} as const

export type NoteView = (typeof NoteView)[keyof typeof NoteView]
