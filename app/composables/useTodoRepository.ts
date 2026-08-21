import type { TodoRepository } from '~/repositories/todo-repository'
import { BroadcastingTodoRepository } from '~/repositories/broadcasting-todo-repository'
import { HttpTodoRepository } from '~/repositories/http-todo-repository'

/**
 * Single composition root for the todo data source. Swapping the
 * implementation is a one-line change here.
 */
export function useTodoRepository(): TodoRepository {
  const { apiBase } = useRuntimeConfig().public

  return new BroadcastingTodoRepository(new HttpTodoRepository(`${apiBase}/todos`))
}
