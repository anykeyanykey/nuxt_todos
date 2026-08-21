import { t } from '#shared/i18n'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id') ?? ''
  const { draft, expectedUpdatedAt } = await readTodoUpdate(event)
  const current = requireTodo(todoStore.findById(id))

  if (current.updatedAt !== expectedUpdatedAt) {
    throw createError({ statusCode: 409, statusMessage: t('api.conflict') })
  }

  return requireTodo(todoStore.update(id, draft))
})
