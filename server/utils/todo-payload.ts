import type { H3Event } from 'h3'
import type { Todo, TodoDraft, TodoItem } from '#shared/types/todo'
import { t } from '#shared/i18n'
import { compactTodoItems, hasErrors, validateTodoDraft } from '#shared/utils/todo'

type TodoWriteBody = Partial<TodoDraft> & { updatedAt?: unknown }

function asString(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function readItem(value: unknown): TodoItem {
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : {}
  const id = asString(record.id).trim()

  return {
    id: id || crypto.randomUUID(),
    text: asString(record.text),
    done: record.done === true,
  }
}

function parseDraft(body: TodoWriteBody | null): TodoDraft {
  const rawItems = Array.isArray(body?.items) ? body.items : []

  const draft: TodoDraft = {
    title: asString(body?.title).trim(),
    items: compactTodoItems(rawItems.map(readItem)),
  }

  const errors = validateTodoDraft(draft)

  if (hasErrors(errors)) {
    throw createError({ statusCode: 422, statusMessage: t('api.invalid'), data: { errors } })
  }

  return draft
}

/** Never trust the client: rebuild the draft from scratch and re-run shared rules. */
export async function readTodoDraft(event: H3Event): Promise<TodoDraft> {
  return parseDraft(await readBody<TodoWriteBody>(event))
}

export async function readTodoUpdate(event: H3Event): Promise<{ draft: TodoDraft; expectedUpdatedAt: string }> {
  const body = await readBody<TodoWriteBody>(event)
  const draft = parseDraft(body)
  const expectedUpdatedAt = asString(body?.updatedAt).trim()

  if (!expectedUpdatedAt) {
    throw createError({ statusCode: 422, statusMessage: t('api.invalid') })
  }

  return { draft, expectedUpdatedAt }
}

/** Messages reach the user through the error modal, so they are user-facing. */
export function requireTodo(todo: Todo | undefined): Todo {
  if (!todo) {
    throw createError({ statusCode: 404, statusMessage: t('api.notFound') })
  }

  return todo
}
