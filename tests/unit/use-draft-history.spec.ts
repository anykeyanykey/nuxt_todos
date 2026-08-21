import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick, ref } from 'vue'
import type { TodoDraft } from '#shared/types/todo'
import { createEmptyTodoDraft, isSameDraft } from '#shared/utils/todo'
import { useDraftHistory } from '~/composables/useDraftHistory'
import { reconstruct } from '~/utils/draft-patch'

function startHistory(initial: TodoDraft = createEmptyTodoDraft()) {
  const scope = effectScope()
  const draft = ref(initial)
  const history = scope.run(() => useDraftHistory(draft))

  if (!history) {
    throw new Error('Failed to start draft history')
  }

  return {
    draft,
    history,
    stop: () => scope.stop(),
  }
}

describe('useDraftHistory', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('coalesces continuous typing in one field into a single undo step', async () => {
    const { draft, history, stop } = startHistory()

    draft.value = { ...draft.value, title: 'П' }
    draft.value = { ...draft.value, title: 'По' }
    draft.value = { ...draft.value, title: 'Покупки' }
    history.flush()

    expect(history.snapshot().patches).toHaveLength(1)
    expect(history.canUndo.value).toBe(true)

    history.undo()
    await nextTick()

    expect(draft.value.title).toBe('')
    expect(history.canUndo.value).toBe(false)
    stop()
  })

  it('commits a typing burst after the idle pause', async () => {
    const { draft, history, stop } = startHistory()

    draft.value = { ...draft.value, title: 'Дом' }
    await vi.advanceTimersByTimeAsync(400)

    expect(history.snapshot().patches).toHaveLength(1)
    expect(history.snapshot().patches[0]).toMatchObject({ type: 'title', to: 'Дом' })
    stop()
  })

  it('starts a new record when the edited field changes', () => {
    const { draft, history, stop } = startHistory({
      title: '',
      items: [{ id: '1', text: '', done: false }],
    })

    draft.value = { ...draft.value, title: 'Список' }
    history.flush()
    draft.value = {
      ...draft.value,
      items: [{ id: '1', text: 'Молоко', done: false }],
    }
    history.flush()

    expect(history.snapshot().patches).toEqual([
      { type: 'title', from: '', to: 'Список' },
      { type: 'itemText', id: '1', from: '', to: 'Молоко' },
    ])
    stop()
  })

  it('records checkbox, add and remove as separate atomic steps', () => {
    const { draft, history, stop } = startHistory({
      title: 'Список',
      items: [{ id: '1', text: 'Молоко', done: false }],
    })

    draft.value = {
      ...draft.value,
      items: [{ id: '1', text: 'Молоко', done: true }],
    }
    draft.value = {
      ...draft.value,
      items: [
        { id: '1', text: 'Молоко', done: true },
        { id: '2', text: '', done: false },
      ],
    }
    draft.value = {
      ...draft.value,
      items: [{ id: '2', text: '', done: false }],
    }

    expect(history.snapshot().patches.map((patch) => patch.type)).toEqual(['itemDone', 'addItem', 'removeItem'])
    stop()
  })

  it('records clearing every checkbox as a single undo step', async () => {
    const { draft, history, stop } = startHistory({
      title: 'Список',
      items: [
        { id: '1', text: 'Молоко', done: true },
        { id: '2', text: 'Хлеб', done: true },
        { id: '3', text: 'Кофе', done: false },
      ],
    })

    draft.value = {
      ...draft.value,
      items: draft.value.items.map((entry) => ({ ...entry, done: false })),
    }

    expect(history.snapshot().patches).toEqual([{ type: 'itemsDone', ids: ['1', '2'], to: false }])

    history.undo()
    await nextTick()

    expect(draft.value.items.map((entry) => entry.done)).toEqual([true, true, false])
    stop()
  })

  it('clears the redo branch when a new change arrives after undo', async () => {
    const { draft, history, stop } = startHistory()

    draft.value = { ...draft.value, title: 'Первый' }
    history.flush()
    draft.value = { ...draft.value, title: 'Второй' }
    history.flush()

    history.undo()
    await nextTick()
    expect(history.canRedo.value).toBe(true)
    expect(draft.value.title).toBe('Первый')

    draft.value = { ...draft.value, title: 'Другой' }
    history.flush()

    expect(history.canRedo.value).toBe(false)
    expect(history.snapshot().patches).toHaveLength(2)
    expect(reconstruct(history.snapshot()).title).toBe('Другой')
    stop()
  })

  it('does not record undo and reset as new patches', async () => {
    const { draft, history, stop } = startHistory()

    draft.value = { ...draft.value, title: 'Черновик' }
    history.flush()
    history.undo()
    await nextTick()

    expect(draft.value.title).toBe('')
    expect(history.snapshot().patches).toHaveLength(1)
    expect(history.canRedo.value).toBe(true)

    history.reset({ title: 'Сервер', items: [] })
    await nextTick()

    expect(isSameDraft(draft.value, { title: 'Сервер', items: [] })).toBe(true)
    expect(history.snapshot().patches).toHaveLength(0)
    expect(history.canUndo.value).toBe(false)
    stop()
  })

  it('restores a snapshot including pending typing', () => {
    const { draft, history, stop } = startHistory()

    draft.value = { ...draft.value, title: 'Не сохранено' }
    const snapshot = history.snapshot()

    history.reset(createEmptyTodoDraft())
    expect(draft.value.title).toBe('')

    history.restore(snapshot)
    expect(draft.value.title).toBe('Не сохранено')
    expect(history.canUndo.value).toBe(true)
    stop()
  })
})
