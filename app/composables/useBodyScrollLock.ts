import type { Ref } from 'vue'

/** Counted so stacked modals don't unlock the page too early. */
let locks = 0
let restoreOverflow = ''

/** Freezes background scrolling while `active` is true. */
export function useBodyScrollLock(active: Ref<boolean>): void {
  if (import.meta.server) {
    return
  }

  function lock(): void {
    if (locks++ === 0) {
      restoreOverflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'
    }
  }

  function unlock(): void {
    if (locks > 0 && --locks === 0) {
      document.body.style.overflow = restoreOverflow
    }
  }

  watch(active, (value) => (value ? lock() : unlock()), { immediate: true })

  onScopeDispose(() => {
    if (active.value) {
      unlock()
    }
  })
}
