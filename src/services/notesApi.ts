import { isApiConfigured } from '@/services/http'
import * as laravelNotesApi from '@/services/laravelNotesApi'
import * as supabaseNotesApi from '@/services/supabaseNotesApi'
import type { NoteDraft } from '@/types/note'

// Notes move from Supabase to the Laravel API with the accounts (see auth.ts): a build
// with VITE_API_URL uses Laravel. Supabase needs the owner's id in each query; Laravel
// takes the account from the session.

export function fetchNotesData(userId: string) {
  return isApiConfigured
    ? laravelNotesApi.fetchNotesData()
    : supabaseNotesApi.fetchNotesData(userId)
}

export function createTab(userId: string, name: string) {
  return isApiConfigured
    ? laravelNotesApi.createTab(name)
    : supabaseNotesApi.createTab(userId, name)
}

export function renameTab(userId: string, id: string, name: string) {
  return isApiConfigured
    ? laravelNotesApi.renameTab(id, name)
    : supabaseNotesApi.renameTab(userId, id, name)
}

export function deleteTab(userId: string, id: string) {
  return isApiConfigured ? laravelNotesApi.deleteTab(id) : supabaseNotesApi.deleteTab(userId, id)
}

export function createNote(userId: string, draft: NoteDraft) {
  return isApiConfigured
    ? laravelNotesApi.createNote(draft)
    : supabaseNotesApi.createNote(userId, draft)
}

export function updateNote(userId: string, id: string, draft: NoteDraft) {
  return isApiConfigured
    ? laravelNotesApi.updateNote(id, draft)
    : supabaseNotesApi.updateNote(userId, id, draft)
}

export function reorderNote(id: string, afterId: string | null) {
  return isApiConfigured
    ? laravelNotesApi.reorderNote(id, afterId)
    : supabaseNotesApi.reorderNote(id, afterId)
}

export function deleteNote(userId: string, id: string) {
  return isApiConfigured ? laravelNotesApi.deleteNote(id) : supabaseNotesApi.deleteNote(userId, id)
}
