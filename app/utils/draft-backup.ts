import type { TodoDraft } from '#shared/types/todo'
import type { DraftHistoryState, DraftPatch } from '~/utils/draft-patch'
import { cloneDraft, clonePatch, isDraftShape, isPatchShape, reconstruct } from '~/utils/draft-patch'

export const DRAFT_BACKUP_VERSION = 1

export interface DraftBackup extends DraftHistoryState {
  v: number
  todoId: string
  sourceUpdatedAt: string | null
}

function storageKey(todoId: string): string {
  return `todo-draft:${todoId}`
}

export function readDraftBackup(todoId: string): DraftBackup | undefined {
  if (!import.meta.client) {
    return undefined
  }

  try {
    const raw = localStorage.getItem(storageKey(todoId))

    if (!raw) {
      return undefined
    }

    const parsed: unknown = JSON.parse(raw)
    const backup = parseBackup(parsed, todoId)

    if (!backup) {
      clearDraftBackup(todoId)
      return undefined
    }

    return backup
  } catch {
    clearDraftBackup(todoId)
    return undefined
  }
}

export function writeDraftBackup(backup: DraftBackup): void {
  if (!import.meta.client) {
    return
  }

  try {
    localStorage.setItem(storageKey(backup.todoId), JSON.stringify(backup))
  } catch {
    // Quota or private mode: crash recovery is best-effort.
  }
}

export function clearDraftBackup(todoId: string): void {
  if (!import.meta.client) {
    return
  }

  try {
    localStorage.removeItem(storageKey(todoId))
  } catch {
    // Ignore storage failures on clear the same way as on write.
  }
}

function parseBackup(value: unknown, todoId: string): DraftBackup | undefined {
  if (!value || typeof value !== 'object') {
    return undefined
  }

  const record = value as Record<string, unknown>

  if (record.v !== DRAFT_BACKUP_VERSION || record.todoId !== todoId) {
    return undefined
  }

  if (record.sourceUpdatedAt !== null && typeof record.sourceUpdatedAt !== 'string') {
    return undefined
  }

  if (!isDraftShape(record.baseline) || !Array.isArray(record.patches) || typeof record.index !== 'number') {
    return undefined
  }

  if (!Number.isInteger(record.index) || record.index < 0 || record.index > record.patches.length) {
    return undefined
  }

  if (!record.patches.every(isPatchShape)) {
    return undefined
  }

  const backup: DraftBackup = {
    v: DRAFT_BACKUP_VERSION,
    todoId,
    sourceUpdatedAt: record.sourceUpdatedAt,
    baseline: cloneDraft(record.baseline),
    patches: (record.patches as DraftPatch[]).map(clonePatch),
    index: record.index,
  }

  try {
    reconstruct(backup)
  } catch {
    return undefined
  }

  return backup
}
