import type { Todo, TodoDraft } from '#shared/types/todo'
import type { TodoRepository } from '~/repositories/todo-repository'
import { publishTodoSync } from '~/utils/todo-sync'

/**
 * Same CRUD contract as the inner repository, plus a fan-out to other tabs.
 * Local cache of the home list is invalidated here so the acting tab does not
 * come back to a stale catalog.
 */
export class BroadcastingTodoRepository implements TodoRepository {
  constructor(private readonly inner: TodoRepository) {}

  list(): Promise<Todo[]> {
    return this.inner.list()
  }

  getById(id: string): Promise<Todo> {
    return this.inner.getById(id)
  }

  async create(draft: TodoDraft): Promise<Todo> {
    const todo = await this.inner.create(draft)

    publishTodoSync({ type: 'created', todo })
    void refreshNuxtData('todos')

    return todo
  }

  async update(id: string, draft: TodoDraft, expectedUpdatedAt: string): Promise<Todo> {
    const todo = await this.inner.update(id, draft, expectedUpdatedAt)

    publishTodoSync({ type: 'updated', todo })
    void refreshNuxtData('todos')

    return todo
  }

  async remove(id: string): Promise<void> {
    await this.inner.remove(id)

    publishTodoSync({ type: 'deleted', id })
    void refreshNuxtData('todos')
  }
}
