import { t } from '#shared/i18n'

export default defineEventHandler((event) => {
  const id = getRouterParam(event, 'id') ?? ''

  if (!todoStore.remove(id)) {
    throw createError({ statusCode: 404, statusMessage: t('api.notFound') })
  }

  setResponseStatus(event, 204)

  return null
})
