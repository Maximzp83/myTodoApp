import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import NoteViewSwitch from '@/components/NoteViewSwitch.vue'
import { NoteView } from '@/types/note'

describe('NoteViewSwitch', () => {
  it('marks the chosen view as pressed and chooses another on click', async () => {
    const wrapper = mount(NoteViewSwitch, {
      props: { modelValue: NoteView.List, previews: true },
    })
    const [list, cards] = wrapper.findAll('button')
    expect(wrapper.get('[role="group"]').attributes('aria-label')).toBe('Notes view')
    expect(list?.text()).toBe('List')
    expect(list?.attributes('aria-pressed')).toBe('true')
    expect(cards?.attributes('aria-pressed')).toBe('false')

    await cards?.trigger('click')
    expect(wrapper.emitted('update:modelValue')).toEqual([[NoteView.Cards]])
  })

  it('turns the previews off and on apart from the view', async () => {
    const wrapper = mount(NoteViewSwitch, {
      props: { modelValue: NoteView.Cards, previews: true },
    })
    const previews = wrapper.findAll('button').find((button) => button.text() === 'Previews')
    expect(previews?.attributes('aria-pressed')).toBe('true')

    await previews?.trigger('click')
    expect(wrapper.emitted('update:previews')).toEqual([[false]])
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()

    await wrapper.setProps({ previews: false })
    expect(previews?.attributes('aria-pressed')).toBe('false')
  })
})
