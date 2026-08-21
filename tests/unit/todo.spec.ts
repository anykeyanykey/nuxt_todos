import { describe, expect, it } from 'vitest'
import type { Todo, TodoDraft, TodoItem } from '#shared/types/todo'
import {
  compactTodoDraft,
  groupCatalog,
  hasErrors,
  isTodoComplete,
  TODO_TEXT_MAX_LENGTH,
  validateTodoDraft,
} from '#shared/utils/todo'

function item(id: string, text: string, done = false): TodoItem {
  return { id, text, done }
}

function draft(title: string, items: TodoItem[] = []): TodoDraft {
  return { title, items }
}

function todo(id: string, title: string, items: TodoItem[], updatedAt: string): Todo {
  return { id, title, items, createdAt: updatedAt, updatedAt }
}

describe('compactTodoDraft', () => {
  it('drops blank and whitespace-only items and trims the rest', () => {
    expect(
      compactTodoDraft(
        draft('Дом', [item('1', '  Молоко  '), item('2', ''), item('3', '   '), item('4', 'Хлеб')]),
      ),
    ).toEqual(draft('Дом', [item('1', 'Молоко'), item('4', 'Хлеб')]))
  })
})

describe('validateTodoDraft', () => {
  it('does not treat empty items as errors', () => {
    const errors = validateTodoDraft(draft('Дом', [item('1', 'Молоко'), item('2', ''), item('3', '   ')]))

    expect(hasErrors(errors)).toBe(false)
    expect(errors.items).toBeUndefined()
  })

  it('still rejects an item that is too long', () => {
    const errors = validateTodoDraft(draft('Дом', [item('1', 'x'.repeat(TODO_TEXT_MAX_LENGTH + 1))]))

    expect(errors.items?.['1']?.text).toBeTruthy()
  })
})

describe('isTodoComplete', () => {
  it('is false for an empty list', () => {
    expect(isTodoComplete({ items: [] })).toBe(false)
  })

  it('is true only when every real item is done', () => {
    expect(isTodoComplete({ items: [item('1', 'Молоко', true), item('2', 'Хлеб', true)] })).toBe(true)
    expect(isTodoComplete({ items: [item('1', 'Молоко', true), item('2', 'Хлеб')] })).toBe(false)
    expect(isTodoComplete({ items: [item('1', 'Молоко', true), item('2', '')] })).toBe(true)
  })
})

describe('groupCatalog', () => {
  it('puts completed lists last and sorts each group by updatedAt desc', () => {
    const olderOpen = todo('1', 'Открытый старый', [item('a', 'Пункт')], '2026-01-01T00:00:00.000Z')
    const newerOpen = todo('2', 'Открытый новый', [item('b', 'Пункт')], '2026-02-01T00:00:00.000Z')
    const olderDone = todo('3', 'Готовый старый', [item('c', 'Пункт', true)], '2026-01-15T00:00:00.000Z')
    const newerDone = todo('4', 'Готовый новый', [item('d', 'Пункт', true)], '2026-03-01T00:00:00.000Z')
    const empty = todo('5', 'Пустой', [], '2026-04-01T00:00:00.000Z')

    const grouped = groupCatalog([olderDone, olderOpen, newerDone, empty, newerOpen])

    expect(grouped.open.map((entry) => entry.id)).toEqual(['5', '2', '1'])
    expect(grouped.done.map((entry) => entry.id)).toEqual(['4', '3'])
  })
})
