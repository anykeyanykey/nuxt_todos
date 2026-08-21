import type { ComputedRef, MaybeRefOrGetter, Ref, WritableComputedRef } from 'vue'
import type { Todo, TodoDraft, TodoDraftErrors } from '#shared/types/todo'
import { t } from '#shared/i18n'
import {
  compactTodoDraft,
  createEmptyTodoDraft,
  hasErrors,
  isSameDraft,
  toDraft,
  validateTodoDraft,
} from '#shared/utils/todo'
import type { DraftBackup } from '~/utils/draft-backup'
import { clearDraftBackup, DRAFT_BACKUP_VERSION, readDraftBackup, writeDraftBackup } from '~/utils/draft-backup'
import { reconstruct } from '~/utils/draft-patch'

const PERSIST_MS = 500

interface TodoEditor {
  draft: Ref<TodoDraft>
  errors: Ref<TodoDraftErrors>
  saving: Ref<boolean>
  failure: Ref<string | undefined>
  isDirty: ComputedRef<boolean>
  canUndo: ComputedRef<boolean>
  canRedo: ComputedRef<boolean>
  restoreOpen: WritableComputedRef<boolean>
  submit: () => Promise<Todo | undefined>
  undo: () => void
  redo: () => void
  flushHistory: () => void
  acceptRestore: () => void
  declineRestore: () => void
  abandon: () => void
}

/**
 * Owns the editing state of a single todo. Knows nothing about routing or
 * markup: `source` is `undefined` for creation and a todo for editing.
 */
export function useTodoEditor(source: Ref<Todo | undefined>, todoId: MaybeRefOrGetter<string>): TodoEditor {
  const repository = useTodoRepository()

  const draft = ref<TodoDraft>(createEmptyTodoDraft())
  const origin = ref<TodoDraft>(createEmptyTodoDraft())
  const errors = ref<TodoDraftErrors>({})
  const saving = ref(false)
  const failure = ref<string>()
  const restoreBackup = ref<DraftBackup>()
  const isDirty = computed(() => !isSameDraft(draft.value, origin.value))

  const history = useDraftHistory(draft)

  let hydrated = false
  let persistTimer: ReturnType<typeof setTimeout> | undefined

  watch(
    source,
    (todo) => {
      origin.value = todo ? toDraft(todo) : createEmptyTodoDraft()
      history.reset(origin.value)
      errors.value = {}
      failure.value = undefined

      if (!hydrated) {
        hydrated = true
        offerRestore()
      }
    },
    { immediate: true },
  )

  watch([history.revision, draft, origin], () => {
    schedulePersist()
  })

  onMounted(() => {
    window.addEventListener('keydown', onKeydown)
    window.addEventListener('pagehide', persistNow)
    document.addEventListener('visibilitychange', onVisibility)
  })

  onUnmounted(() => {
    window.removeEventListener('keydown', onKeydown)
    window.removeEventListener('pagehide', persistNow)
    document.removeEventListener('visibilitychange', onVisibility)
    clearPersistTimer()
  })

  const restoreOpen = computed({
    get: () => restoreBackup.value !== undefined,
    set: (open: boolean) => {
      if (!open) {
        declineRestore()
      }
    },
  })

  function currentId(): string {
    return toValue(todoId)
  }

  function offerRestore(): void {
    const backup = readDraftBackup(currentId())

    if (!backup) {
      return
    }

    if (isSameDraft(reconstruct(backup), origin.value)) {
      clearDraftBackup(currentId())
      return
    }

    restoreBackup.value = backup
  }

  function acceptRestore(): void {
    const backup = restoreBackup.value
    restoreBackup.value = undefined

    if (backup) {
      history.restore(backup)
    }
  }

  function declineRestore(): void {
    if (!restoreBackup.value) {
      return
    }

    restoreBackup.value = undefined
    clearDraftBackup(currentId())
  }

  function forgetSession(): void {
    restoreBackup.value = undefined
    history.reset(draft.value)
    clearDraftBackup(currentId())
    clearPersistTimer()
  }

  function abandon(): void {
    restoreBackup.value = undefined
    history.reset(origin.value)
    clearDraftBackup(currentId())
    clearPersistTimer()
  }

  function schedulePersist(): void {
    if (restoreBackup.value) {
      return
    }

    clearPersistTimer()
    persistTimer = setTimeout(() => {
      persistTimer = undefined
      persistNow()
    }, PERSIST_MS)
  }

  function persistNow(): void {
    if (restoreBackup.value) {
      return
    }

    const id = currentId()

    if (isSameDraft(draft.value, origin.value)) {
      clearDraftBackup(id)
      return
    }

    writeDraftBackup({
      v: DRAFT_BACKUP_VERSION,
      todoId: id,
      sourceUpdatedAt: source.value?.updatedAt ?? null,
      ...history.snapshot(),
    })
  }

  function clearPersistTimer(): void {
    if (persistTimer !== undefined) {
      clearTimeout(persistTimer)
      persistTimer = undefined
    }
  }

  function onVisibility(): void {
    if (document.visibilityState === 'hidden') {
      persistNow()
    }
  }

  function onKeydown(event: KeyboardEvent): void {
    if (restoreBackup.value || saving.value) {
      return
    }

    if (!(event.ctrlKey || event.metaKey) || event.altKey) {
      return
    }

    const key = event.key.toLowerCase()

    if (key === 'z' && event.shiftKey) {
      event.preventDefault()
      history.redo()
      return
    }

    if (key === 'z') {
      event.preventDefault()
      history.undo()
      return
    }

    if (key === 'y') {
      event.preventDefault()
      history.redo()
    }
  }

  async function submit(): Promise<Todo | undefined> {
    history.flush()
    const payload = compactTodoDraft(draft.value)
    errors.value = validateTodoDraft(payload)
    failure.value = undefined

    if (hasErrors(errors.value)) {
      return undefined
    }

    saving.value = true

    try {
      const current = source.value
      const saved = current
        ? await repository.update(current.id, payload, current.updatedAt)
        : await repository.create(payload)

      forgetSession()

      return saved
    } catch (error) {
      errors.value = toFieldErrors(error) ?? {}
      failure.value = toErrorMessage(error, t('editor.saveFailed'))

      return undefined
    } finally {
      saving.value = false
    }
  }

  return {
    draft,
    errors,
    saving,
    failure,
    isDirty,
    canUndo: history.canUndo,
    canRedo: history.canRedo,
    restoreOpen,
    submit,
    undo: history.undo,
    redo: history.redo,
    flushHistory: history.flush,
    acceptRestore,
    declineRestore,
    abandon,
  }
}
