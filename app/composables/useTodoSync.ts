import type { TodoSyncEvent } from '~/utils/todo-sync'
import { subscribeTodoSync } from '~/utils/todo-sync'

/** Subscribe to todo changes from other tabs. Unsubscribes with the caller. */
export function useTodoSync(handler: (event: TodoSyncEvent) => void): void {
  if (import.meta.server) {
    return
  }

  const stop = subscribeTodoSync((event) => handler(event))

  onUnmounted(stop)
}
