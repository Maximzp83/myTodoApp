import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import TodoItem from '@/components/TodoItem.vue'
import { formatTodoDate, TodoPriorityId, type Todo } from '@/types/todo'

const todo: Todo = {
  id: 'todo-1',
  title: 'Write report',
  completed: false,
  createdAt: '2026-08-14T12:00:00.000Z',
  priorityId: TodoPriorityId.High,
  categoryId: 'work',
  note: null,
}
const categories = [
  { id: 'work', name: 'Work' },
  { id: 'home', name: 'Home' },
]

function mountItem(showCategory = true) {
  return mount(TodoItem, {
    props: { todo, categories, toggling: false, showCategory },
    attachTo: document.body,
  })
}

describe('TodoItem', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('shows the priority, and the category only where the tab does not name it', () => {
    // In reading order: the priority comes after the title and its category.
    const texts = (wrapper: ReturnType<typeof mountItem>) =>
      wrapper
        .findAll('.todo-item__title, .todo-item__tag, .todo-priority')
        .map((part) => part.text())
    expect(texts(mountItem())).toEqual(['Write report', 'Work', 'High'])
    expect(texts(mountItem(false))).toEqual(['Write report', 'High'])
  })

  it('keeps the date, the category, and Delete in the actions menu', async () => {
    const wrapper = mountItem()
    const more = wrapper.get('button[aria-label="Actions for Write report"]')
    expect(wrapper.find('select').exists()).toBe(false)

    await more.trigger('click')
    expect(more.attributes('aria-expanded')).toBe('true')
    const date = wrapper.get('time')
    expect(date.attributes('datetime')).toBe(todo.createdAt)
    expect(date.text()).toBe(formatTodoDate(todo.createdAt))
    expect(wrapper.get('label[for="category-todo-1"]').text()).toBe('Category for Write report')

    await wrapper.get('button[aria-label="Delete Write report"]').trigger('click')
    expect(wrapper.emitted('remove')).toEqual([['todo-1']])
  })

  it('moves the task to another category and closes the menu', async () => {
    const wrapper = mountItem()
    const more = wrapper.get('button[aria-label="Actions for Write report"]')
    await more.trigger('click')

    await wrapper.get('select').setValue('home')

    expect(wrapper.emitted('move')).toEqual([['todo-1', 'home']])
    expect(wrapper.find('select').exists()).toBe(false)
    expect(document.activeElement).toBe(more.element)
  })
})
