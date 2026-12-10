import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import NoteViewSwitch from '@/components/NoteViewSwitch.vue'
import { NoteView } from '@/types/note'

describe('NoteViewSwitch', () => {
  it('marks the chosen view as pressed and chooses another on click', async () => {
    const wrapper = mount(NoteViewSwitch, { props: { modelValue: NoteView.List } })
    const [list, cards] = wrapper.findAll('button')
    expect(wrapper.get('[role="group"]').attributes('aria-label')).toBe('Notes view')
    expect(list?.text()).toBe('List')
    expect(list?.attributes('aria-pressed')).toBe('true')
    expect(cards?.attributes('aria-pressed')).toBe('false')

    await cards?.trigger('click')
    expect(wrapper.emitted('update:modelValue')).toEqual([[NoteView.Cards]])
  })
})
