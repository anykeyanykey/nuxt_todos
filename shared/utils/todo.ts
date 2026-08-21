import type { Todo, TodoDraft, TodoDraftErrors, TodoItem, TodoItemErrors } from '#shared/types/todo'
import { t } from '#shared/i18n'

/** Route param that switches the editor page into "create" mode. */
export const NEW_TODO_ID = 'new'

export const TODO_TITLE_MAX_LENGTH = 80
export const TODO_TEXT_MAX_LENGTH = 500
export const TODO_ITEMS_MAX = 50

export function createEmptyTodoItem(): TodoItem {
  return { id: crypto.randomUUID(), text: '', done: false }
}

export function createEmptyTodoDraft(): TodoDraft {
  return { title: '', items: [] }
}

export function toDraft(todo: Todo): TodoDraft {
  return {
    title: todo.title,
    items: todo.items.map((item) => ({ ...item })),
  }
}

export function countCompleted(items: TodoItem[]): number {
  return items.filter((item) => item.done).length
}

/** A list is complete only when it has real items and every one of them is done. */
export function isTodoComplete(todo: Pick<Todo, 'items'>): boolean {
  const items = compactTodoItems(todo.items)

  return items.length > 0 && items.every((item) => item.done)
}

function byUpdatedAtDesc(left: Todo, right: Todo): number {
  return right.updatedAt.localeCompare(left.updatedAt)
}

/** Open lists first, completed last. Each group: recently updated first. */
export function groupCatalog(todos: Todo[]): { open: Todo[]; done: Todo[] } {
  const open: Todo[] = []
  const done: Todo[] = []

  for (const todo of todos) {
    if (isTodoComplete(todo)) {
      done.push(todo)
    } else {
      open.push(todo)
    }
  }

  return {
    open: open.sort(byUpdatedAtDesc),
    done: done.sort(byUpdatedAtDesc),
  }
}

/** Blank rows are a UI affordance, not items. */
export function isBlankTodoItem(item: TodoItem): boolean {
  return !item.text.trim()
}

export function compactTodoItems(items: TodoItem[]): TodoItem[] {
  return items
    .filter((item) => !isBlankTodoItem(item))
    .map((item) => ({ ...item, text: item.text.trim() }))
}

export function compactTodoDraft(draft: TodoDraft): TodoDraft {
  return {
    title: draft.title,
    items: compactTodoItems(draft.items),
  }
}

export function isSameDraft(left: TodoDraft, right: TodoDraft): boolean {
  if (left.title !== right.title || left.items.length !== right.items.length) {
    return false
  }

  return left.items.every((item, index) => {
    const other = right.items[index]

    if (!other) {
      return false
    }

    return item.id === other.id && item.text === other.text && item.done === other.done
  })
}

/**
 * The only source of truth for draft rules: the form and the API handler
 * both call it, so client and server can never disagree.
 */
export function validateTodoDraft(draft: TodoDraft): TodoDraftErrors {
  const errors: TodoDraftErrors = {}
  const title = draft.title.trim()

  if (!title) {
    errors.title = t('validation.titleRequired')
  } else if (title.length > TODO_TITLE_MAX_LENGTH) {
    errors.title = t('validation.titleMax', { max: TODO_TITLE_MAX_LENGTH })
  }

  const items = compactTodoItems(draft.items)

  if (items.length > TODO_ITEMS_MAX) {
    errors.list = t('validation.itemsMax', { max: TODO_ITEMS_MAX })
  }

  const itemErrors: Record<string, TodoItemErrors> = {}

  for (const item of items) {
    const itemError: TodoItemErrors = {}

    if (item.text.length > TODO_TEXT_MAX_LENGTH) {
      itemError.text = t('validation.itemMax', { max: TODO_TEXT_MAX_LENGTH })
    }

    if (itemError.text) {
      itemErrors[item.id] = itemError
    }
  }

  if (Object.keys(itemErrors).length) {
    errors.items = itemErrors
  }

  return errors
}

export function hasErrors(errors: TodoDraftErrors): boolean {
  if (errors.title || errors.list) {
    return true
  }

  return Object.values(errors.items ?? {}).some((item) => Boolean(item.text))
}
