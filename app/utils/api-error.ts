import type { TodoDraftErrors } from '#shared/types/todo'

interface ApiErrorBody {
  message?: string
  statusMessage?: string
  data?: { errors?: TodoDraftErrors }
}

function readBody(error: unknown): ApiErrorBody | undefined {
  return (error as { data?: ApiErrorBody } | undefined)?.data
}

/** Field-level errors returned by a 422 response, if the server sent any. */
export function toFieldErrors(error: unknown): TodoDraftErrors | undefined {
  return readBody(error)?.data?.errors
}

export function toErrorMessage(error: unknown, fallback: string): string {
  const body = readBody(error)

  return body?.message ?? body?.statusMessage ?? fallback
}
