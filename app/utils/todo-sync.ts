import type { Todo } from '#shared/types/todo'

export type TodoSyncEvent =
  | { type: 'created'; todo: Todo }
  | { type: 'updated'; todo: Todo }
  | { type: 'deleted'; id: string }

const CHANNEL_NAME = 'todo-sync'

let channel: BroadcastChannel | undefined

function getChannel(): BroadcastChannel | undefined {
  if (!import.meta.client || typeof BroadcastChannel === 'undefined') {
    return undefined
  }

  channel ??= new BroadcastChannel(CHANNEL_NAME)

  return channel
}

export function publishTodoSync(event: TodoSyncEvent): void {
  getChannel()?.postMessage(event)
}

export function subscribeTodoSync(handler: (event: TodoSyncEvent) => void): () => void {
  const bus = getChannel()

  if (!bus) {
    return () => {}
  }

  const listener = (message: MessageEvent<TodoSyncEvent>) => {
    handler(message.data)
  }

  bus.addEventListener('message', listener)

  return () => bus.removeEventListener('message', listener)
}
