import { computed, nextTick, onScopeDispose, ref, watch } from 'vue'
import type { ComputedRef, Ref } from 'vue'
import type { TodoDraft } from '#shared/types/todo'
import type { DraftHistoryState, DraftPatch } from '~/utils/draft-patch'
import {
  applyPatch,
  cloneDraft,
  clonePatch,
  diffDraft,
  invertPatch,
  isTextPatch,
  pushPatch,
  reconstruct,
  textFieldKey,
} from '~/utils/draft-patch'

const TEXT_IDLE_MS = 400

interface PendingText {
  patch: Extract<DraftPatch, { type: 'title' | 'itemText' }>
  field: string
}

export interface DraftHistory {
  canUndo: ComputedRef<boolean>
  canRedo: ComputedRef<boolean>
  revision: Ref<number>
  undo: () => void
  redo: () => void
  flush: () => void
  reset: (next?: TodoDraft) => void
  restore: (state: DraftHistoryState) => void
  snapshot: () => DraftHistoryState
}

export function useDraftHistory(draft: Ref<TodoDraft>): DraftHistory {
  const baseline = ref(cloneDraft(draft.value))
  const patches = ref<DraftPatch[]>([])
  const index = ref(0)
  const revision = ref(0)
  const pending = ref<PendingText>()

  let applying = false
  let lastSeen = cloneDraft(draft.value)
  let idleTimer: ReturnType<typeof setTimeout> | undefined

  const canUndo = computed(() => index.value > 0 || pending.value !== undefined)
  const canRedo = computed(() => index.value < patches.value.length)

  watch(
    draft,
    () => {
      if (applying) {
        return
      }

      const next = cloneDraft(draft.value)
      const changes = diffDraft(lastSeen, next)
      lastSeen = next

      if (!changes.length) {
        return
      }

      record(changes)
    },
    { deep: true, flush: 'sync' },
  )

  onScopeDispose(() => {
    clearIdle()
  })

  function touch(): void {
    revision.value += 1
  }

  function record(changes: DraftPatch[]): void {
    const [only] = changes

    if (changes.length === 1 && only && isTextPatch(only)) {
      const field = textFieldKey(only)

      if (pending.value && pending.value.field === field) {
        pending.value = { ...pending.value, patch: { ...pending.value.patch, to: only.to } }
        scheduleIdle()
        touch()
        return
      }

      flushPending()
      dropRedo()
      pending.value = { patch: { ...only }, field: field ?? 'title' }
      scheduleIdle()
      touch()
      return
    }

    flushPending()
    dropRedo()

    for (const patch of changes) {
      commit(patch)
    }

    touch()
  }

  function commit(patch: DraftPatch): void {
    if (isTextPatch(patch) && patch.from === patch.to) {
      return
    }

    const next = pushPatch(currentState(), patch)
    baseline.value = next.baseline
    patches.value = next.patches
    index.value = next.index
  }

  function currentState(): DraftHistoryState {
    return {
      baseline: cloneDraft(baseline.value),
      patches: patches.value.map(clonePatch),
      index: index.value,
    }
  }

  function dropRedo(): void {
    if (index.value < patches.value.length) {
      patches.value = patches.value.slice(0, index.value)
    }
  }

  function flushPending(): void {
    const current = pending.value

    if (!current) {
      return
    }

    pending.value = undefined
    clearIdle()
    commit(current.patch)
    touch()
  }

  function scheduleIdle(): void {
    clearIdle()
    idleTimer = setTimeout(() => {
      idleTimer = undefined
      flushPending()
    }, TEXT_IDLE_MS)
  }

  function clearIdle(): void {
    if (idleTimer !== undefined) {
      clearTimeout(idleTimer)
      idleTimer = undefined
    }
  }

  function runSilent(mutate: () => void): void {
    applying = true
    mutate()
    lastSeen = cloneDraft(draft.value)
    void nextTick(() => {
      applying = false
    })
  }

  function flush(): void {
    flushPending()
  }

  function undo(): void {
    flushPending()

    if (index.value === 0) {
      return
    }

    const patch = patches.value[index.value - 1]

    if (!patch) {
      return
    }

    runSilent(() => {
      draft.value = applyPatch(draft.value, invertPatch(patch))
      index.value -= 1
    })
    touch()
  }

  function redo(): void {
    flushPending()

    const patch = patches.value[index.value]

    if (!patch) {
      return
    }

    runSilent(() => {
      draft.value = applyPatch(draft.value, patch)
      index.value += 1
    })
    touch()
  }

  function reset(next?: TodoDraft): void {
    pending.value = undefined
    clearIdle()

    runSilent(() => {
      if (next) {
        draft.value = cloneDraft(next)
      }

      const current = cloneDraft(draft.value)
      baseline.value = current
      patches.value = []
      index.value = 0
    })
    touch()
  }

  function restore(state: DraftHistoryState): void {
    pending.value = undefined
    clearIdle()

    runSilent(() => {
      baseline.value = cloneDraft(state.baseline)
      patches.value = state.patches.map(clonePatch)
      index.value = state.index
      draft.value = reconstruct(state)
    })
    touch()
  }

  function snapshot(): DraftHistoryState {
    const state = currentState()

    if (!pending.value) {
      return state
    }

    return pushPatch(state, pending.value.patch)
  }

  return { canUndo, canRedo, revision, undo, redo, flush, reset, restore, snapshot }
}
