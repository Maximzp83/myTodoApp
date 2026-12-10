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

type ChangeListener = (event: Pick<MediaQueryListEvent, 'matches'>) => void

// jsdom has no matchMedia: a phone or a larger screen, which can turn into the other.
function stubScreen(phone: boolean) {
  const listeners = new Set<ChangeListener>()
  vi.stubGlobal('matchMedia', () => ({
    matches: phone,
    addEventListener: (_type: 'change', listener: ChangeListener) => listeners.add(listener),
    removeEventListener: (_type: 'change', listener: ChangeListener) => listeners.delete(listener),
  }))
  return {
    async becomePhone(matches: boolean) {
      listeners.forEach((listener) => listener({ matches }))
      await nextTick()
    },
  }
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
    mountSheet()
    const input = document.querySelector('input')
    expect(input).not.toBeNull()
    expect(input?.closest('dialog')).toBeNull()
  })

  it('keeps what was typed when the screen changes between the layouts', async () => {
    const screen = stubScreen(false)
    mountSheet()
    const input = document.querySelector('input')
    if (!input) throw new Error('Expected the content')
    input.value = 'Draft'

    await screen.becomePhone(true)
    expect(document.querySelector('dialog input')).toBe(input)
    await screen.becomePhone(false)
    expect(input.closest('dialog')).toBeNull()
    expect(input.value).toBe('Draft')
  })

  it('closes when the screen leaves the phone layout, and stays closed on return', async () => {
    const screen = stubScreen(true)
    const { open } = mountSheet()
    const dialog = document.querySelector('dialog')
    open.value = true
    await nextTick()
    expect(dialog?.open).toBe(true)

    await screen.becomePhone(false)
    expect(open.value).toBe(false)
    expect(dialog?.open).toBe(false)
    await screen.becomePhone(true)
    expect(dialog?.open).toBe(false)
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
