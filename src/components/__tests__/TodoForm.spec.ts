import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import TodoForm from '@/components/TodoForm.vue'
import { prioritiesList, TodoPriorityId } from '@/types/todo'

const categories = [
  { id: 'work', name: 'Work' },
  { id: 'personal', name: 'Personal' },
]

describe('TodoForm', () => {
  it('offers every priority and selects normal by default', () => {
    const wrapper = mount(TodoForm, {
      props: { categories: [], defaultCategoryId: null, chooseCategory: true },
    })
    const prioritySelect = wrapper.get<HTMLSelectElement>('#todo-priority')

    expect(
      prioritySelect.findAll('option').map((option) => Number(option.attributes('value'))),
    ).toEqual(prioritiesList.map((priority) => priority.id))
    expect(Number(prioritySelect.element.value)).toBe(TodoPriorityId.Normal)
  })

  it('emits the selected priority and resets the form', async () => {
    const wrapper = mount(TodoForm, {
      props: { categories: [], defaultCategoryId: null, chooseCategory: true },
    })
    const titleInput = wrapper.get<HTMLInputElement>('#new-todo')
    const prioritySelect = wrapper.get<HTMLSelectElement>('#todo-priority')

    await titleInput.setValue('Critical task')
    await prioritySelect.setValue(String(TodoPriorityId.Critical))
    await wrapper.get('form').trigger('submit')

    expect(wrapper.emitted('add')).toEqual([['Critical task', TodoPriorityId.Critical, null]])
    expect(titleInput.element.value).toBe('Critical task')
    await wrapper.setProps({ resetVersion: 1 })
    expect(titleInput.element.value).toBe('')
    expect(Number(prioritySelect.element.value)).toBe(TodoPriorityId.Normal)
  })

  it('offers a category on All tasks and resets it after submission', async () => {
    const wrapper = mount(TodoForm, {
      props: { categories, defaultCategoryId: null, chooseCategory: true },
    })
    const categorySelect = wrapper.get<HTMLSelectElement>('#todo-category')
    expect(categorySelect.element.selectedOptions[0]?.text).toBe('Uncategorized')

    await categorySelect.setValue('personal')
    await wrapper.get('#new-todo').setValue('Personal task')
    await wrapper.get('form').trigger('submit')

    expect(wrapper.emitted('add')).toEqual([['Personal task', TodoPriorityId.Normal, 'personal']])
    await wrapper.setProps({ resetVersion: 1 })
    expect(categorySelect.element.selectedOptions[0]?.text).toBe('Uncategorized')
  })

  it('adds tasks to the category of the tab without offering another', async () => {
    const wrapper = mount(TodoForm, {
      props: { categories, defaultCategoryId: 'work', chooseCategory: false },
    })
    expect(wrapper.find('#todo-category').exists()).toBe(false)

    await wrapper.get('#new-todo').setValue('Work task')
    await wrapper.get('form').trigger('submit')
    await wrapper.setProps({ defaultCategoryId: 'personal' })
    await wrapper.get('form').trigger('submit')

    expect(wrapper.emitted('add')).toEqual([
      ['Work task', TodoPriorityId.Normal, 'work'],
      ['Work task', TodoPriorityId.Normal, 'personal'],
    ])
  })

  it('forgets a category chosen on All tasks when the tab picks one', async () => {
    const wrapper = mount(TodoForm, {
      props: { categories, defaultCategoryId: null, chooseCategory: true },
    })
    await wrapper.get('#todo-category').setValue('personal')

    // From All tasks to Uncategorized: the tab's category is null on both.
    await wrapper.setProps({ chooseCategory: false })
    await wrapper.get('#new-todo').setValue('Uncategorized task')
    await wrapper.get('form').trigger('submit')
    expect(wrapper.emitted('add')).toEqual([['Uncategorized task', TodoPriorityId.Normal, null]])

    await wrapper.setProps({ chooseCategory: true })
    expect(wrapper.get<HTMLSelectElement>('#todo-category').element.selectedOptions[0]?.text).toBe(
      'Uncategorized',
    )
  })
})
