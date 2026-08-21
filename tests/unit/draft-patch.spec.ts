import { describe, expect, it } from 'vitest'
import type { TodoDraft, TodoItem } from '#shared/types/todo'
import { isSameDraft } from '#shared/utils/todo'
import {
  applyPatch,
  applyPatches,
  cloneDraft,
  diffDraft,
  DRAFT_HISTORY_LIMIT,
  invertPatch,
  isPatchShape,
  isTextPatch,
  pushPatch,
  reconstruct,
  textFieldKey,
  type DraftHistoryState,
  type DraftPatch,
} from '~/utils/draft-patch'

function item(id: string, text: string, done = false): TodoItem {
  return { id, text, done }
}

function draft(title: string, items: TodoItem[] = []): TodoDraft {
  return { title, items }
}

function emptyState(baseline: TodoDraft = draft('')): DraftHistoryState {
  return { baseline, patches: [], index: 0 }
}

describe('diffDraft', () => {
  it('returns nothing when drafts match', () => {
    const current = draft('Дом', [item('1', 'Пыль', true)])

    expect(diffDraft(current, cloneDraft(current))).toEqual([])
  })

  it('records a title change', () => {
    expect(diffDraft(draft('Старое'), draft('Новое'))).toEqual([
      { type: 'title', from: 'Старое', to: 'Новое' },
    ])
  })

  it('records item text and done on the same id', () => {
    const from = draft('Список', [item('1', 'Молоко'), item('2', 'Хлеб')])
    const to = draft('Список', [item('1', 'Молоко', true), item('2', 'Батон')])

    expect(diffDraft(from, to)).toEqual([
      { type: 'itemDone', id: '1', from: false, to: true },
      { type: 'itemText', id: '2', from: 'Хлеб', to: 'Батон' },
    ])
  })

  it('records adding an item at the insertion index', () => {
    const added = item('2', 'Хлеб')
    const from = draft('Список', [item('1', 'Молоко')])
    const to = draft('Список', [item('1', 'Молоко'), added])

    expect(diffDraft(from, to)).toEqual([{ type: 'addItem', item: added, index: 1 }])
  })

  it('records removing an item at the original index', () => {
    const removed = item('1', 'Молоко')
    const from = draft('Список', [removed, item('2', 'Хлеб')])
    const to = draft('Список', [item('2', 'Хлеб')])

    expect(diffDraft(from, to)).toEqual([{ type: 'removeItem', item: removed, index: 0 }])
  })

  it('records clearing many checkboxes as one itemsDone patch', () => {
    const from = draft('Список', [item('1', 'Молоко', true), item('2', 'Хлеб', true), item('3', 'Кофе')])
    const to = draft('Список', [item('1', 'Молоко'), item('2', 'Хлеб'), item('3', 'Кофе')])

    expect(diffDraft(from, to)).toEqual([{ type: 'itemsDone', ids: ['1', '2'], to: false }])
  })
})

describe('applyPatch and invertPatch', () => {
  it.each([
    { type: 'title', from: 'A', to: 'B' } satisfies DraftPatch,
    { type: 'itemText', id: '1', from: 'Молоко', to: 'новый' } satisfies DraftPatch,
    { type: 'itemDone', id: '1', from: false, to: true } satisfies DraftPatch,
    { type: 'itemsDone', ids: ['1'], to: true } satisfies DraftPatch,
    { type: 'addItem', item: item('2', 'Хлеб'), index: 1 } satisfies DraftPatch,
    { type: 'removeItem', item: item('1', 'Молоко'), index: 0 } satisfies DraftPatch,
  ])('round-trips $type', (patch) => {
    const origin = draft('A', [item('1', 'Молоко')])
    const changed = applyPatch(origin, patch)

    expect(isSameDraft(applyPatch(changed, invertPatch(patch)), origin)).toBe(true)
    expect(isSameDraft(applyPatches(origin, [patch, invertPatch(patch)]), origin)).toBe(true)
  })

  it('throws when the target item is missing', () => {
    expect(() => applyPatch(draft('A'), { type: 'itemText', id: 'missing', from: '', to: 'x' })).toThrow(
      /item missing is missing/,
    )
  })
})

describe('pushPatch', () => {
  it('discards the redo branch when a new patch is pushed', () => {
    let state = emptyState(draft(''))
    state = pushPatch(state, { type: 'title', from: '', to: 'Раз' })
    state = pushPatch(state, { type: 'title', from: 'Раз', to: 'Два' })
    state = { ...state, index: 1 }

    state = pushPatch(state, { type: 'title', from: 'Раз', to: 'Три' })

    expect(state.patches).toHaveLength(2)
    expect(state.index).toBe(2)
    expect(reconstruct(state).title).toBe('Три')
  })

  it('keeps at most 50 patches and moves the oldest into the baseline', () => {
    let state = emptyState(draft(''))

    for (let step = 1; step <= DRAFT_HISTORY_LIMIT + 1; step += 1) {
      state = pushPatch(state, { type: 'title', from: state.baseline.title, to: `шаг ${step}` })
    }

    expect(state.patches).toHaveLength(DRAFT_HISTORY_LIMIT)
    expect(state.baseline.title).toBe('шаг 1')
    expect(reconstruct(state).title).toBe(`шаг ${DRAFT_HISTORY_LIMIT + 1}`)
  })
})

describe('patch helpers', () => {
  it('identifies text fields for coalescing', () => {
    expect(isTextPatch({ type: 'title', from: '', to: 'a' })).toBe(true)
    expect(textFieldKey({ type: 'itemText', id: '1', from: '', to: 'a' })).toBe('itemText:1')
    expect(textFieldKey({ type: 'itemDone', id: '1', from: false, to: true })).toBeUndefined()
  })

  it('rejects unknown patch shapes', () => {
    expect(isPatchShape({ type: 'title', from: 1, to: 'a' })).toBe(false)
    expect(isPatchShape({ type: 'explode' })).toBe(false)
  })
})
