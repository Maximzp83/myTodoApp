import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import BottomSheet from '@/components/BottomSheet.vue'

beforeAll(() => {
  // jsdom does not implement modal dialogs.
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function () {
    if (!this.open) return
    this.open = false
    this.dispatchEvent(new Event('close'))
  }
})

// jsdom has no matchMedia: a phone or a larger screen.
function stubScreen(phone: boolean) {
  vi.stubGlobal('matchMedia', () => ({
    matches: phone,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }))
}

// A parent that opens the sheet and closes it when asked, as the task page does.
function mountSheet() {
  const open = ref(false)
  const Parent = defineComponent(
    () => () =>
      h(
        BottomSheet,
        { title: 'New task', open: open.value, onClose: () => (open.value = false) },
        () => [h('label', { for: 'title' }, 'Title'), h('input', { id: 'title' })],
      ),
  )
  return { wrapper: mount(Parent, { attachTo: document.body }), open }
}

describe('BottomSheet', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    document.body.innerHTML = ''
  })

  it('leaves the content in place on a larger screen', () => {
    stubScreen(false)
    const { wrapper } = mountSheet()
    expect(wrapper.find('dialog').exists()).toBe(false)
    expect(wrapper.find('input').exists()).toBe(true)
  })

  it('opens the content as a sheet on a phone and focuses its first control', async () => {
    stubScreen(true)
    const { wrapper, open } = mountSheet()
    const dialog = wrapper.get<HTMLDialogElement>('dialog')
    expect(dialog.element.open).toBe(false)
    expect(dialog.attributes('aria-labelledby')).toBe(wrapper.get('h2').attributes('id'))
    expect(wrapper.get('h2').text()).toBe('New task')

    open.value = true
    await nextTick()
    expect(dialog.element.open).toBe(true)
    expect(document.activeElement).toBe(wrapper.get('input').element)
  })

  it('closes from its Close button, the backdrop, or the parent', async () => {
    stubScreen(true)
    const { wrapper, open } = mountSheet()
    const dialog = wrapper.get<HTMLDialogElement>('dialog')

    open.value = true
    await nextTick()
    await wrapper.get('button[aria-label="Close"]').trigger('click')
    expect(open.value).toBe(false)
    expect(dialog.element.open).toBe(false)

    open.value = true
    await nextTick()
    await dialog.trigger('click')
    expect(open.value).toBe(false)

    open.value = true
    await nextTick()
    await wrapper.get('input').trigger('click')
    expect(open.value).toBe(true)
    open.value = false
    await nextTick()
    expect(dialog.element.open).toBe(false)
  })
})
