import { onScopeDispose, ref, watch, type ShallowRef } from 'vue'

type ElementRef = Readonly<ShallowRef<HTMLElement | null>>

/**
 * Whether an Escape key press closes the open list of a select. The browser closes that list
 * itself, and a menu or dialog around the select should stay open.
 */
export function closesSelectList(event: KeyboardEvent) {
  const select = event.target instanceof Element ? event.target.closest('select') : null
  if (!select) return false
  try {
    return select.matches(':open')
  } catch {
    // A browser without :open shows the system list, which keeps Escape to itself.
    return false
  }
}

/**
 * A button that shows a panel below it, such as a menu. The panel closes on Escape, which
 * returns focus to the button, on a click outside the root element, and when focus moves
 * to another part of the page.
 */
export function useDropdown(root: ElementRef, trigger: ElementRef) {
  const open = ref(false)

  function close(focusTrigger = false) {
    open.value = false
    if (focusTrigger) trigger.value?.focus()
  }

  function toggle() {
    open.value = !open.value
  }

  function isInside(target: EventTarget | null) {
    return target instanceof Node && (root.value?.contains(target) ?? false)
  }

  function closeOnOutsidePointer(event: Event) {
    if (!isInside(event.target)) close()
  }

  function closeOnEscape(event: KeyboardEvent) {
    if (event.key !== 'Escape' || closesSelectList(event)) return
    event.preventDefault()
    close(true)
  }

  // relatedTarget is null when focus leaves the window: the panel stays open then.
  function onFocusOut(event: FocusEvent) {
    if (open.value && event.relatedTarget !== null && !isInside(event.relatedTarget)) close()
  }

  function stopListening() {
    document.removeEventListener('pointerdown', closeOnOutsidePointer)
    document.removeEventListener('keydown', closeOnEscape)
  }

  watch(open, (isOpen) => {
    if (!isOpen) return stopListening()
    document.addEventListener('pointerdown', closeOnOutsidePointer)
    document.addEventListener('keydown', closeOnEscape)
  })
  onScopeDispose(stopListening)

  return { open, toggle, close, onFocusOut }
}
