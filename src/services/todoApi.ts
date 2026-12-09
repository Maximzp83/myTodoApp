import { isApiConfigured } from '@/services/http'
import * as laravelTodoApi from '@/services/laravelTodoApi'
import * as supabaseTodoApi from '@/services/supabaseTodoApi'
import type { TodoCategoryFilter } from '@/types/category'
import type { TodoPriorityId } from '@/types/todo'

// Tasks and categories move from Supabase to the Laravel API with the accounts (see
// auth.ts): a build with VITE_API_URL uses Laravel. Supabase needs the owner's id in each
// query; Laravel takes the account from the session.

export function fetchAccountData(userId: string) {
  return isApiConfigured
    ? laravelTodoApi.fetchAccountData()
    : supabaseTodoApi.fetchAccountData(userId)
}

export function createCategory(userId: string, name: string) {
  return isApiConfigured
    ? laravelTodoApi.createCategory(name)
    : supabaseTodoApi.createCategory(userId, name)
}

export function renameCategory(userId: string, id: string, name: string) {
  return isApiConfigured
    ? laravelTodoApi.renameCategory(id, name)
    : supabaseTodoApi.renameCategory(userId, id, name)
}

export function deleteCategory(userId: string, id: string) {
  return isApiConfigured
    ? laravelTodoApi.deleteCategory(id)
    : supabaseTodoApi.deleteCategory(userId, id)
}

export function createTodo(
  userId: string,
  title: string,
  priorityId: TodoPriorityId,
  categoryId: string | null,
) {
  return isApiConfigured
    ? laravelTodoApi.createTodo(title, priorityId, categoryId)
    : supabaseTodoApi.createTodo(userId, title, priorityId, categoryId)
}

export function updateTodo(
  userId: string,
  id: string,
  changes: { completed?: boolean; category_id?: string | null; note?: string | null },
) {
  return isApiConfigured
    ? laravelTodoApi.updateTodo(id, changes)
    : supabaseTodoApi.updateTodo(userId, id, changes)
}

export function deleteTodo(userId: string, id: string) {
  return isApiConfigured ? laravelTodoApi.deleteTodo(id) : supabaseTodoApi.deleteTodo(userId, id)
}

export function deleteCompleted(userId: string, categoryId: TodoCategoryFilter) {
  return isApiConfigured
    ? laravelTodoApi.deleteCompleted(categoryId)
    : supabaseTodoApi.deleteCompleted(userId, categoryId)
}

/** Tasks from the version without accounts; the Laravel API does not import them. */
export function hasBrowserData() {
  return isApiConfigured ? false : supabaseTodoApi.hasBrowserData()
}

export function importBrowserData(userId: string) {
  if (isApiConfigured) throw new Error('Importing browser tasks is not available.')
  return supabaseTodoApi.importBrowserData(userId)
}
