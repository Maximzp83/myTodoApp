import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import PasswordResetPanel from '@/components/PasswordResetPanel.vue'

describe('PasswordResetPanel', () => {
  it('asks for a new password of at least 8 characters for the account', async () => {
    const wrapper = mount(PasswordResetPanel, {
      props: { busy: false, email: 'a@example.com', error: '' },
    })
    expect(wrapper.text()).toContain('For a@example.com.')
    expect(wrapper.get('#new-password').attributes('minlength')).toBe('8')

    await wrapper.get('#new-password').setValue('new-password')
    await wrapper.get('form').trigger('submit')
    expect(wrapper.emitted('submit')).toEqual([['new-password']])

    const cancel = wrapper.findAll('button').find((button) => button.text() === 'Cancel')
    await cancel?.trigger('click')
    expect(wrapper.emitted('dismiss')).toHaveLength(1)
  })

  it('shows why the password was not saved and locks the form while saving', () => {
    const wrapper = mount(PasswordResetPanel, {
      props: { busy: true, email: 'a@example.com', error: 'This link has expired.' },
    })
    expect(wrapper.get('[role="alert"]').text()).toBe('This link has expired.')
    expect(wrapper.get<HTMLFieldSetElement>('fieldset').element.disabled).toBe(true)
  })
})
