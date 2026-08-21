import type { Todo, TodoDraft } from '#shared/types/todo'
import type { TodoRepository } from '~/repositories/todo-repository'

export class HttpTodoRepository implements TodoRepository {
  constructor(private readonly baseUrl: string) {}

  list(): Promise<Todo[]> {
    return $fetch<Todo[]>(this.baseUrl)
  }

  getById(id: string): Promise<Todo> {
    return $fetch<Todo>(this.resource(id))
  }

  create(draft: TodoDraft): Promise<Todo> {
    return $fetch<Todo>(this.baseUrl, { method: 'POST', body: draft })
  }

  update(id: string, draft: TodoDraft, expectedUpdatedAt: string): Promise<Todo> {
    return $fetch<Todo>(this.resource(id), { method: 'PUT', body: { ...draft, updatedAt: expectedUpdatedAt } })
  }

  async remove(id: string): Promise<void> {
    await $fetch(this.resource(id), { method: 'DELETE' })
  }

  private resource(id: string): string {
    return `${this.baseUrl}/${encodeURIComponent(id)}`
  }
}
