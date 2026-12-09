import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.hoisted(() => {
  vi.stubEnv('VITE_API_URL', '/api')
})

import {
  createTodo,
  deleteCategory,
  deleteCompleted,
  deleteTodo,
  fetchAccountData,
  renameCategory,
  updateTodo,
} from '@/services/laravelTodoApi'
import type { components } from '@/types/api'
import { TodoPriorityId } from '@/types/todo'

const fetchMock = vi.fn<typeof fetch>()
const todo: components['schemas']['TodoResource'] = {
  id: 'todo-a',
  title: 'Buy milk',
  completed: false,
  createdAt: '2026-12-09T10:00:00.123456Z',
  priorityId: 3,
  categoryId: 'category-a',
  note: null,
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function sent(call = 0) {
  const [url, init] = fetchMock.mock.calls[call] ?? []
  return { url, method: init?.method, body: init?.body ? JSON.parse(String(init.body)) : undefined }
}

describe('Laravel tasks and categories', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })

  it('loads categories and tasks together', async () => {
    fetchMock.mockImplementation(async (url) =>
      String(url) === '/api/categories' ? json([{ id: 'category-a', name: 'Work' }]) : json([todo]),
    )

    await expect(fetchAccountData()).resolves.toEqual({
      categories: [{ id: 'category-a', name: 'Work' }],
      todos: [{ ...todo, priorityId: TodoPriorityId.High }],
    })
  })

  it('rejects a task with a priority the app does not know', async () => {
    fetchMock.mockImplementation(async (url) =>
      String(url) === '/api/categories' ? json([]) : json([{ ...todo, priorityId: 7 }]),
    )

    await expect(fetchAccountData()).rejects.toThrow('A task has an unsupported priority.')
  })

  it('creates a task with the fields the API expects', async () => {
    fetchMock.mockResolvedValue(json(todo, 201))

    await expect(createTodo('Buy milk', TodoPriorityId.High, null)).resolves.toEqual(todo)

    expect(sent()).toEqual({
      url: '/api/todos',
      method: 'POST',
      body: { title: 'Buy milk', priorityId: 3, categoryId: null },
    })
  })

  it('sends only the fields that change', async () => {
    fetchMock.mockImplementation(async () => json(todo))

    await updateTodo('todo-a', { completed: true })
    await updateTodo('todo-a', { category_id: null })
    await updateTodo('todo-a', { note: '  Kept as typed  ' })

    expect([sent(0), sent(1), sent(2)]).toEqual([
      { url: '/api/todos/todo-a', method: 'PATCH', body: { completed: true } },
      { url: '/api/todos/todo-a', method: 'PATCH', body: { categoryId: null } },
      { url: '/api/todos/todo-a', method: 'PATCH', body: { note: '  Kept as typed  ' } },
    ])
  })

  it('renames and deletes a category', async () => {
    fetchMock.mockResolvedValueOnce(json({ id: 'category-a', name: 'Home' }))
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }))

    await expect(renameCategory('category-a', 'Home')).resolves.toEqual({
      id: 'category-a',
      name: 'Home',
    })
    await expect(deleteCategory('category-a')).resolves.toBe('category-a')

    expect(sent(0)).toEqual({
      url: '/api/categories/category-a',
      method: 'PATCH',
      body: { name: 'Home' },
    })
    expect(sent(1)).toEqual({
      url: '/api/categories/category-a',
      method: 'DELETE',
      body: undefined,
    })
  })

  it('treats a task that is already gone as deleted', async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }))
    fetchMock.mockResolvedValueOnce(json({ message: 'Not Found' }, 404))
    fetchMock.mockResolvedValueOnce(json({ message: 'Server Error' }, 500))

    await expect(deleteTodo('todo-a')).resolves.toEqual(['todo-a'])
    await expect(deleteTodo('todo-a')).resolves.toEqual(['todo-a'])
    await expect(deleteTodo('todo-a')).rejects.toThrow('Something went wrong on the server.')
  })

  it.each([
    [undefined, '/api/todos/completed'],
    [null, '/api/todos/completed?category=none'],
    ['category-a', '/api/todos/completed?category=category-a'],
  ])('clears completed tasks for the filter %s', async (filter, url) => {
    fetchMock.mockResolvedValue(json({ deletedIds: ['todo-a', 'todo-b'] }))

    await expect(deleteCompleted(filter)).resolves.toEqual(['todo-a', 'todo-b'])

    expect(sent()).toEqual({ url, method: 'DELETE', body: undefined })
  })
})
