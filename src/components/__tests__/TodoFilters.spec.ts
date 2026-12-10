import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import TodoFilters from '@/components/TodoFilters.vue'
import { TodoFilter, TodoPriorityId } from '@/types/todo'

function mountFilters(priorityId: TodoPriorityId | null = null, inSheet = false) {
  return mount(TodoFilters, {
    props: { modelValue: TodoFilter.All, priorityId, inSheet },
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

  it('shows the priorities as buttons in the phone filter sheet', async () => {
    const wrapper = mountFilters(TodoPriorityId.Low, true)
    expect(wrapper.find('button[aria-expanded]').exists()).toBe(false)
    const group = wrapper.get('[aria-label="Filter Todos by priority"]')
    const low = group.findAll('button').find((button) => button.text() === 'Low')
    expect(low?.attributes('aria-pressed')).toBe('true')

    await group.findAll('button')[0]?.trigger('click')
    expect(wrapper.emitted('update:priorityId')).toEqual([[null]])
  })
})
