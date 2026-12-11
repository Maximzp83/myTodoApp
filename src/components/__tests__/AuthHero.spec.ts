import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import AuthHero from '@/components/AuthHero.vue'

describe('AuthHero', () => {
  it('says what Notivo is, and hides its pictures from screen readers', () => {
    const wrapper = mount(AuthHero)
    expect(wrapper.get('.auth-hero__tagline').text()).toBe('Notes and tasks in one calm place.')
    expect(wrapper.findAll('li').map((point) => point.text())).toEqual([
      'Notes in tabs, as a list or as cards',
      'Tasks with categories and priorities',
      'On every device, in light and dark',
    ])
    expect(wrapper.find('h1, h2, h3').exists()).toBe(false)
    expect(wrapper.get('svg').attributes('aria-hidden')).toBe('true')
    expect(wrapper.get('.auth-hero__preview').attributes('aria-hidden')).toBe('true')
  })
})
