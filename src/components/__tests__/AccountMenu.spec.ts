import { nextTick } from 'vue'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import AccountMenu from '@/components/AccountMenu.vue'

const props = { email: 'maria@example.com', busy: false, refreshDisabled: false }

function mountMenu(overrides: Partial<typeof props> = {}) {
  const wrapper = mount(AccountMenu, { props: { ...props, ...overrides }, attachTo: document.body })
  const trigger = wrapper.get('button[aria-label="Account"]')
  const panel = wrapper.get('.account-menu__panel')
  const item = (name: string) => {
    const button = wrapper
      .findAll<HTMLButtonElement>('.account-menu__item')
      .find((item) => item.text() === name)
    if (!button) throw new Error(`No menu item ${name}`)
    return button
  }
  return { wrapper, trigger, panel, item }
}

describe('AccountMenu', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('shows the account initial and opens the email and actions on click', async () => {
    const { trigger, panel } = mountMenu()
    expect(trigger.text()).toBe('M')
    expect(trigger.attributes('aria-expanded')).toBe('false')
    expect(panel.isVisible()).toBe(false)

    await trigger.trigger('click')

    expect(trigger.attributes('aria-expanded')).toBe('true')
    expect(trigger.attributes('aria-controls')).toBe(panel.attributes('id'))
    expect(panel.isVisible()).toBe(true)
    expect(panel.text()).toContain('maria@example.com')
  })

  it('refreshes and closes, returning focus to the account button', async () => {
    const { wrapper, trigger, panel, item } = mountMenu()
    await trigger.trigger('click')
    await item('Refresh').trigger('click')

    expect(wrapper.emitted('refresh')).toEqual([[]])
    expect(panel.isVisible()).toBe(false)
    expect(document.activeElement).toBe(trigger.element)
  })

  it('signs out and shows the pending sign-out', async () => {
    const { wrapper, trigger, item } = mountMenu()
    await trigger.trigger('click')
    await item('Sign out').trigger('click')
    expect(wrapper.emitted('logout')).toEqual([[]])

    await wrapper.setProps({ busy: true })
    expect(item('Signing out…').attributes('disabled')).toBeDefined()
  })

  it('disables Refresh while the section is loading', async () => {
    const { item } = mountMenu({ refreshDisabled: true })
    expect(item('Refresh').attributes('disabled')).toBeDefined()
  })

  it('closes on Escape and returns focus to the account button', async () => {
    const { trigger, panel, item } = mountMenu()
    await trigger.trigger('click')
    item('Sign out').element.focus()

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await nextTick()

    expect(panel.isVisible()).toBe(false)
    expect(document.activeElement).toBe(trigger.element)
  })

  it('closes on a click outside and when focus moves elsewhere, not on a click inside', async () => {
    const outside = document.body.appendChild(document.createElement('button'))
    const { trigger, panel } = mountMenu()
    await trigger.trigger('click')

    panel.element.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    await nextTick()
    expect(panel.isVisible()).toBe(true)

    outside.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    await nextTick()
    expect(panel.isVisible()).toBe(false)

    await trigger.trigger('click')
    await trigger.trigger('focusout', { relatedTarget: outside })
    expect(panel.isVisible()).toBe(false)
  })
})
