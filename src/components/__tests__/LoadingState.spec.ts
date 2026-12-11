import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import LoadingState from '@/components/LoadingState.vue'

describe('LoadingState', () => {
  it('tells screen readers what is loading, with the spinner hidden from them', () => {
    const wrapper = mount(LoadingState, { props: { label: 'Loading tasks…' } })
    const status = wrapper.get('[role="status"]')
    expect(status.text()).toBe('Loading tasks…')
    expect(wrapper.get('.loading-state__spinner').attributes('aria-hidden')).toBe('true')
  })
})
