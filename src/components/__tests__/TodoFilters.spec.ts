import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import TodoFilters from '@/components/TodoFilters.vue'
import { TodoFilter, TodoPriorityId } from '@/types/todo'

function mountFilters(priorityId: TodoPriorityId | null = null) {
  return mount(TodoFilters, {
    props: { modelValue: TodoFilter.All, priorityId },
    attachTo: document.body,
  })
}

describe('TodoFilters', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('filters by status with pressed buttons', async () => {
    const wrapper = mountFilters()
    const active = wrapper.findAll('button').find((button) => button.text() === 'Active')
    await active?.trigger('click')
    expect(wrapper.emitted('update:modelValue')).toEqual([[TodoFilter.Active]])
  })

  it('chooses a priority from a menu that names the chosen one', async () => {
    const wrapper = mountFilters(TodoPriorityId.High)
    const menuButton = wrapper.get('button[aria-expanded]')
    expect(menuButton.text()).toBe('Priority High')
    expect(wrapper.find('[aria-label="Filter Todos by priority"]').exists()).toBe(false)

    await menuButton.trigger('click')
    const options = wrapper.get('[aria-label="Filter Todos by priority"]').findAll('button')
    expect(options.map((option) => option.text())).toEqual([
      'All priorities',
      'Low',
      'Normal',
      'High',
      'Critical',
    ])
    expect(options[3]?.attributes('aria-pressed')).toBe('true')

    await options[4]?.trigger('click')
    expect(wrapper.emitted('update:priorityId')).toEqual([[TodoPriorityId.Critical]])
    expect(wrapper.find('[aria-label="Filter Todos by priority"]').exists()).toBe(false)
    expect(document.activeElement).toBe(menuButton.element)
  })
})
