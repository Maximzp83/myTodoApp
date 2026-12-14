import { ApiError, apiRequest, apiSend } from '@/services/http'
import type { components } from '@/types/api'
import type { TodoCategory, TodoCategoryFilter } from '@/types/category'
import { isTodoPriorityId, type Todo, type TodoPriorityId } from '@/types/todo'

// Tasks and categories in the Laravel API. It knows the account from the session.
type Schemas = components['schemas']

function toTodo(resource: Schemas['TodoResource']): Todo {
  if (!isTodoPriorityId(resource.priorityId)) throw new Error('A task has an unsupported priority.')
  return {
    id: resource.id,
    title: resource.title,
    completed: resource.completed,
    createdAt: resource.createdAt,
    priorityId: resource.priorityId,
    categoryId: resource.categoryId,
    note: resource.note,
  }
}

function toCategory({ id, name }: Schemas['CategoryResource']): TodoCategory {
  return { id, name }
}

export async function fetchAccountData() {
  const [categories, todos] = await Promise.all([
    apiRequest<Schemas['CategoryResource'][]>('/categories'),
    apiRequest<Schemas['TodoResource'][]>('/todos'),
  ])
  return { categories: categories.map(toCategory), todos: todos.map(toTodo) }
}

export async function createCategory(name: string) {
  const body: Schemas['CategoryRequest'] = { name }
  return toCategory(
    await apiRequest<Schemas['CategoryResource']>('/categories', { method: 'POST', body }),
  )
}

export async function renameCategory(id: string, name: string) {
  const body: Schemas['CategoryRequest'] = { name }
  return toCategory(
    await apiRequest<Schemas['CategoryResource']>(`/categories/${id}`, { method: 'PATCH', body }),
  )
}

/** Its tasks stay, without a category. */
export async function deleteCategory(id: string) {
  await apiSend(`/categories/${id}`, { method: 'DELETE' })
  return id
}

export async function createTodo(
  title: string,
  priorityId: TodoPriorityId,
  categoryId: string | null,
) {
  const body: Schemas['StoreTodoRequest'] = { title, priorityId, categoryId }
  return toTodo(await apiRequest<Schemas['TodoResource']>('/todos', { method: 'POST', body }))
}

export async function updateTodo(
  id: string,
  changes: { completed?: boolean; category_id?: string | null; note?: string | null },
) {
  // Only the fields that change are sent.
  const body: Schemas['UpdateTodoRequest'] = {}
  if (changes.completed !== undefined) body.completed = changes.completed
  if ('category_id' in changes) body.categoryId = changes.category_id ?? null
  if ('note' in changes) body.note = changes.note ?? null
  return toTodo(
    await apiRequest<Schemas['TodoResource']>(`/todos/${id}`, { method: 'PATCH', body }),
  )
}

/** Returns the deleted ids; a task already deleted elsewhere counts as deleted. */
export async function deleteTodo(id: string) {
  try {
    await apiSend(`/todos/${id}`, { method: 'DELETE' })
  } catch (cause) {
    if (!(cause instanceof ApiError && cause.status === 404)) throw cause
  }
  return [id]
}

export async function deleteCompleted(categoryId: TodoCategoryFilter) {
  const query =
    categoryId === undefined ? '' : `?${new URLSearchParams({ category: categoryId ?? 'none' })}`
  const { deletedIds } = await apiRequest<{ deletedIds: string[] }>(`/todos/completed${query}`, {
    method: 'DELETE',
  })
  return deletedIds
}
