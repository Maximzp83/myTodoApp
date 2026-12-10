import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import TodoCategoryForm from '@/components/TodoCategoryForm.vue'

async function openForm(wrapper: VueWrapper) {
  await wrapper.get('button').trigger('click')
  await flushPromises()
}

describe('TodoCategoryForm', () => {
  it('opens behind a button and returns focus to it when cancelled', async () => {
    const wrapper = mount(TodoCategoryForm, {
      props: { categories: [] },
      attachTo: document.body,
    })
    try {
      expect(wrapper.find('form').exists()).toBe(false)
      await openForm(wrapper)
      expect(document.activeElement).toBe(wrapper.get('#new-category').element)

      await wrapper.get('#new-category').setValue('Work')
      await wrapper.get('form').trigger('keydown', { key: 'Escape' })
      await flushPromises()
      expect(wrapper.find('form').exists()).toBe(false)
      expect(document.activeElement?.textContent?.trim()).toBe('New category')

      await openForm(wrapper)
      expect(wrapper.get<HTMLInputElement>('#new-category').element.value).toBe('')
      await wrapper
        .findAll('button')
        .find((button) => button.text() === 'Cancel')
        ?.trigger('click')
      await flushPromises()
      expect(wrapper.find('form').exists()).toBe(false)
    } finally {
      wrapper.unmount()
    }
  })

  it('requires a name, emits the trimmed name, and closes after a reset', async () => {
    const wrapper = mount(TodoCategoryForm, { props: { categories: [] } })
    await openForm(wrapper)
    const input = wrapper.get<HTMLInputElement>('#new-category')
    const button = wrapper.get<HTMLButtonElement>('button[type="submit"]')
    expect(button.element.disabled).toBe(true)

    await input.setValue('   ')
    expect(button.element.disabled).toBe(true)

    await input.setValue('  Work  ')
    await wrapper.get('form').trigger('submit')

    expect(wrapper.emitted('create')).toEqual([['Work']])
    expect(input.element.value).toBe('  Work  ')
    await wrapper.setProps({ resetVersion: 1 })
    await flushPromises()
    expect(wrapper.find('form').exists()).toBe(false)
    await openForm(wrapper)
    expect(wrapper.get<HTMLInputElement>('#new-category').element.value).toBe('')
  })

  it('explains duplicate names and prevents their submission', async () => {
    const wrapper = mount(TodoCategoryForm, {
      props: { categories: [{ id: 'work', name: 'Work' }] },
    })

    await openForm(wrapper)
    await wrapper.get('#new-category').setValue('  wOrK ')
    await wrapper.get('form').trigger('submit')

    expect(wrapper.get('[role="status"]').text()).toBe('A category with this name already exists.')
    expect(wrapper.get<HTMLButtonElement>('button[type="submit"]').element.disabled).toBe(true)
    expect(wrapper.emitted('create')).toBeUndefined()
  })
})
