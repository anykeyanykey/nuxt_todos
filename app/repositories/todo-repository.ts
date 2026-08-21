import type { Todo, TodoDraft } from '#shared/types/todo'

/**
 * Contract the UI depends on. Pages and composables never touch a transport
 * directly, so the HTTP client can be replaced (mock, GraphQL, local storage)
 * without touching a single component.
 */
export interface TodoRepository {
  list(): Promise<Todo[]>
  getById(id: string): Promise<Todo>
  create(draft: TodoDraft): Promise<Todo>
  update(id: string, draft: TodoDraft, expectedUpdatedAt: string): Promise<Todo>
  remove(id: string): Promise<void>
}
