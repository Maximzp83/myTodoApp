import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import TodoList from '@/components/TodoList.vue'

function mountEmptyList(hasHiddenTodos: boolean) {
  return mount(TodoList, {
    props: {
      todos: [],
      categories: [],
      togglingIds: new Set<string>(),
      showCategory: true,
      hasHiddenTodos,
    },
  })
}

describe('TodoList', () => {
  it('offers to add the first task to an empty tab', async () => {
    const wrapper = mountEmptyList(false)
    expect(wrapper.get('.empty-state__title').text()).toBe('No tasks here yet.')
    const action = wrapper.get('.empty-state button')
    expect(action.text()).toBe('Add a task')

    await action.trigger('click')
    expect(wrapper.emitted('add')).toEqual([[]])
  })

  it('explains that filters hide the tasks and offers to show them all', async () => {
    const wrapper = mountEmptyList(true)
    expect(wrapper.get('.empty-state__title').text()).toBe('No tasks match these filters.')
    const action = wrapper.get('.empty-state button')
    expect(action.text()).toBe('Show all tasks')

    await action.trigger('click')
    expect(wrapper.emitted('showAll')).toEqual([[]])
  })
})
