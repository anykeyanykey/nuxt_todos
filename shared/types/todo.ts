export interface TodoItem {
  id: string
  text: string
  done: boolean
}

/** A named list of todo items. */
export interface Todo {
  id: string
  title: string
  items: TodoItem[]
  createdAt: string
  updatedAt: string
}

/** Editable part of a todo: everything the user controls. */
export type TodoDraft = Pick<Todo, 'title' | 'items'>

export interface TodoItemErrors {
  text?: string
}

export interface TodoDraftErrors {
  title?: string
  /** List-level, e.g. too many items. Per-item messages live in `items`. */
  list?: string
  items?: Record<string, TodoItemErrors>
}
