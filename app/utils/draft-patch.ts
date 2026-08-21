import type { TodoDraft, TodoItem } from '#shared/types/todo'

export const DRAFT_HISTORY_LIMIT = 50

export type DraftPatch =
  | { type: 'title'; from: string; to: string }
  | { type: 'itemText'; id: string; from: string; to: string }
  | { type: 'itemDone'; id: string; from: boolean; to: boolean }
  | { type: 'itemsDone'; ids: string[]; to: boolean }
  | { type: 'addItem'; item: TodoItem; index: number }
  | { type: 'removeItem'; item: TodoItem; index: number }

export interface DraftHistoryState {
  baseline: TodoDraft
  patches: DraftPatch[]
  index: number
}

export function cloneItem(item: TodoItem): TodoItem {
  return { id: item.id, text: item.text, done: item.done }
}

export function cloneDraft(draft: TodoDraft): TodoDraft {
  return {
    title: draft.title,
    items: draft.items.map(cloneItem),
  }
}

export function clonePatch(patch: DraftPatch): DraftPatch {
  if (patch.type === 'addItem' || patch.type === 'removeItem') {
    return { type: patch.type, item: cloneItem(patch.item), index: patch.index }
  }

  if (patch.type === 'itemsDone') {
    return { type: 'itemsDone', ids: [...patch.ids], to: patch.to }
  }

  return { ...patch }
}

export function isTextPatch(patch: DraftPatch): patch is Extract<DraftPatch, { type: 'title' | 'itemText' }> {
  return patch.type === 'title' || patch.type === 'itemText'
}

/** Stable id of the field a text patch edits, used to coalesce a typing burst. */
export function textFieldKey(patch: DraftPatch): string | undefined {
  if (patch.type === 'title') {
    return 'title'
  }

  if (patch.type === 'itemText') {
    return `itemText:${patch.id}`
  }

  return undefined
}

export function invertPatch(patch: DraftPatch): DraftPatch {
  switch (patch.type) {
    case 'title':
      return { type: 'title', from: patch.to, to: patch.from }
    case 'itemText':
      return { type: 'itemText', id: patch.id, from: patch.to, to: patch.from }
    case 'itemDone':
      return { type: 'itemDone', id: patch.id, from: patch.to, to: patch.from }
    case 'itemsDone':
      return { type: 'itemsDone', ids: [...patch.ids], to: !patch.to }
    case 'addItem':
      return { type: 'removeItem', item: cloneItem(patch.item), index: patch.index }
    case 'removeItem':
      return { type: 'addItem', item: cloneItem(patch.item), index: patch.index }
  }
}

export function applyPatch(draft: TodoDraft, patch: DraftPatch): TodoDraft {
  const next = cloneDraft(draft)

  switch (patch.type) {
    case 'title':
      next.title = patch.to
      break
    case 'itemText': {
      const item = findItem(next, patch.id)
      item.text = patch.to
      break
    }
    case 'itemDone': {
      const item = findItem(next, patch.id)
      item.done = patch.to
      break
    }
    case 'itemsDone':
      for (const id of patch.ids) {
        findItem(next, id).done = patch.to
      }
      break
    case 'addItem':
      next.items.splice(patch.index, 0, cloneItem(patch.item))
      break
    case 'removeItem': {
      const current = next.items[patch.index]

      if (current?.id === patch.item.id) {
        next.items.splice(patch.index, 1)
        break
      }

      const index = next.items.findIndex((item) => item.id === patch.item.id)

      if (index < 0) {
        throw new Error('Cannot apply removeItem patch')
      }

      next.items.splice(index, 1)
      break
    }
  }

  return next
}

export function applyPatches(draft: TodoDraft, patches: readonly DraftPatch[]): TodoDraft {
  return patches.reduce(applyPatch, cloneDraft(draft))
}

export function reconstruct(state: DraftHistoryState): TodoDraft {
  return applyPatches(state.baseline, state.patches.slice(0, state.index))
}

export function pushPatch(state: DraftHistoryState, patch: DraftPatch): DraftHistoryState {
  const patches = state.patches.slice(0, state.index).map(clonePatch)

  patches.push(clonePatch(patch))

  let baseline = cloneDraft(state.baseline)

  if (patches.length > DRAFT_HISTORY_LIMIT) {
    const oldest = patches.shift()

    if (oldest) {
      baseline = applyPatch(baseline, oldest)
    }
  }

  return { baseline, patches, index: patches.length }
}

export function diffDraft(from: TodoDraft, to: TodoDraft): DraftPatch[] {
  const patches: DraftPatch[] = []

  if (from.title !== to.title) {
    patches.push({ type: 'title', from: from.title, to: to.title })
  }

  const fromIds = from.items.map((item) => item.id)
  const toIds = to.items.map((item) => item.id)
  const sameOrder = fromIds.length === toIds.length && fromIds.every((id, index) => id === toIds[index])

  if (sameOrder) {
    const patchesByItem: DraftPatch[] = []
    const doneIds: string[] = []
    let doneTo: boolean | undefined
    let mixedDone = false

    for (const [index, current] of from.items.entries()) {
      const next = to.items[index]

      if (!next) {
        continue
      }

      if (current.text !== next.text) {
        patchesByItem.push({ type: 'itemText', id: current.id, from: current.text, to: next.text })
      }

      if (current.done !== next.done) {
        if (doneTo === undefined) {
          doneTo = next.done
        } else if (doneTo !== next.done) {
          mixedDone = true
        }

        doneIds.push(current.id)
        patchesByItem.push({ type: 'itemDone', id: current.id, from: current.done, to: next.done })
      }
    }

    if (!mixedDone && doneIds.length > 1 && doneTo !== undefined) {
      return [
        ...patches,
        ...patchesByItem.filter((patch) => patch.type !== 'itemDone'),
        { type: 'itemsDone', ids: doneIds, to: doneTo },
      ]
    }

    return [...patches, ...patchesByItem]
  }

  const fromSet = new Set(fromIds)
  const toSet = new Set(toIds)
  const added = to.items.filter((item) => !fromSet.has(item.id))
  const removed = from.items.filter((item) => !toSet.has(item.id))

  if (added.length === 1 && removed.length === 0) {
    const item = added[0]

    if (item) {
      patches.push({ type: 'addItem', item: cloneItem(item), index: toIds.indexOf(item.id) })
    }

    return patches
  }

  if (removed.length === 1 && added.length === 0) {
    const item = removed[0]

    if (item) {
      patches.push({ type: 'removeItem', item: cloneItem(item), index: fromIds.indexOf(item.id) })
    }

    return patches
  }

  for (let index = from.items.length - 1; index >= 0; index -= 1) {
    const item = from.items[index]

    if (item) {
      patches.push({ type: 'removeItem', item: cloneItem(item), index })
    }
  }

  for (const [index, item] of to.items.entries()) {
    patches.push({ type: 'addItem', item: cloneItem(item), index })
  }

  return patches
}

export function isDraftShape(value: unknown): value is TodoDraft {
  if (!value || typeof value !== 'object') {
    return false
  }

  const record = value as Record<string, unknown>

  if (typeof record.title !== 'string' || !Array.isArray(record.items)) {
    return false
  }

  return record.items.every(isItemShape)
}

export function isPatchShape(value: unknown): value is DraftPatch {
  if (!value || typeof value !== 'object') {
    return false
  }

  const record = value as Record<string, unknown>

  switch (record.type) {
    case 'title':
      return typeof record.from === 'string' && typeof record.to === 'string'
    case 'itemText':
      return typeof record.id === 'string' && typeof record.from === 'string' && typeof record.to === 'string'
    case 'itemDone':
      return typeof record.id === 'string' && typeof record.from === 'boolean' && typeof record.to === 'boolean'
    case 'itemsDone':
      return (
        Array.isArray(record.ids) &&
        record.ids.length > 0 &&
        record.ids.every((id) => typeof id === 'string') &&
        typeof record.to === 'boolean'
      )
    case 'addItem':
    case 'removeItem':
      return isItemShape(record.item) && typeof record.index === 'number' && Number.isInteger(record.index) && record.index >= 0
    default:
      return false
  }
}

function isItemShape(value: unknown): value is TodoItem {
  if (!value || typeof value !== 'object') {
    return false
  }

  const record = value as Record<string, unknown>

  return typeof record.id === 'string' && typeof record.text === 'string' && typeof record.done === 'boolean'
}

function findItem(draft: TodoDraft, id: string): TodoItem {
  const item = draft.items.find((entry) => entry.id === id)

  if (!item) {
    throw new Error(`Cannot apply patch: item ${id} is missing`)
  }

  return item
}
