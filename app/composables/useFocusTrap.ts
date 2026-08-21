import type { Ref } from 'vue'

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

const FOCUS_VISIBLE_CLASS = 'is-focus-visible'

/** Only the most recently activated trap reacts, so nested modals behave. */
const stack: symbol[] = []

/**
 * Keeps keyboard focus inside `container` while `active` is true and returns it
 * to the previously focused element afterwards.
 */
export function useFocusTrap(container: Ref<HTMLElement | undefined>, active: Ref<boolean>): { focusInitial: () => void } {
  if (import.meta.server) {
    return { focusInitial: () => {} }
  }

  const id = Symbol('focus-trap')
  let restoreTo: HTMLElement | undefined

  function isTopmost(): boolean {
    return stack.at(-1) === id
  }

  function focusables(): HTMLElement[] {
    const root = container.value

    if (!root) {
      return []
    }

    // getClientRects() drops elements hidden by display/visibility.
    return [...root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)].filter(
      (element) => element.getClientRects().length > 0,
    )
  }

  function moveFocus(element: HTMLElement): void {
    element.focus({ preventScroll: true })

    // Programmatic focus is not :focus-visible in Chromium, so the ring would
    // stay hidden until Tab. Mark it the same way the keyboard would.
    if (element.matches(':focus') && !element.matches(':focus-visible')) {
      element.classList.add(FOCUS_VISIBLE_CLASS)
      element.addEventListener('blur', () => element.classList.remove(FOCUS_VISIBLE_CLASS), { once: true })
    }
  }

  function focusInitial(): void {
    const root = container.value

    if (!root) {
      return
    }

    const items = focusables()
    const marked = root.querySelector<HTMLElement>('[data-autofocus]:not([disabled])')
    const footerButton = root.querySelector<HTMLElement>('footer button:not([disabled])')
    const notClose = items.find((element) => !element.classList.contains('ui-modal__close'))
    const target = marked ?? footerButton ?? notClose ?? items[0] ?? root

    if (target && root.contains(target)) {
      moveFocus(target)
    }
  }

  function onKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Tab' || !isTopmost()) {
      return
    }

    const items = focusables()

    if (!items.length) {
      event.preventDefault()
      container.value?.focus()

      return
    }

    const edge = event.shiftKey ? items[0] : items.at(-1)

    if (document.activeElement === edge) {
      event.preventDefault()
      const wrap = event.shiftKey ? items.at(-1) : items[0]

      if (wrap) {
        moveFocus(wrap)
      }
    }
  }

  /** Focus can also leave by mouse or programmatically, so pull it back. */
  function onFocusIn(event: FocusEvent): void {
    if (!isTopmost() || !container.value || container.value.contains(event.target as Node)) {
      return
    }

    focusInitial()
  }

  function activate(): void {
    const previous = document.activeElement

    restoreTo = previous instanceof HTMLElement ? previous : undefined
    stack.push(id)
    document.addEventListener('keydown', onKeydown)
    document.addEventListener('focusin', onFocusIn)
    void nextTick(focusInitial)
  }

  function deactivate(): void {
    const index = stack.indexOf(id)

    if (index !== -1) {
      stack.splice(index, 1)
    }

    document.removeEventListener('keydown', onKeydown)
    document.removeEventListener('focusin', onFocusIn)
    restoreTo?.focus()
    restoreTo = undefined
  }

  watch(active, (value) => (value ? activate() : deactivate()), { immediate: true })

  // The panel is behind v-if + Transition, so `active` can flip before the
  // element exists. Retry once the container is in the DOM.
  watch(container, (root) => {
    if (root && active.value && isTopmost()) {
      void nextTick(focusInitial)
    }
  })

  onScopeDispose(() => {
    if (active.value) {
      deactivate()
    }
  })

  return { focusInitial }
}
