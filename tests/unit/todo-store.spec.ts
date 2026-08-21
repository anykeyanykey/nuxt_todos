import { describe, expect, it, vi } from 'vitest'
import { createTodoStore } from '../../server/utils/todo-store'

describe('createTodoStore', () => {
  it('creates a todo with generated id and matching timestamps', () => {
    const store = createTodoStore()
    const created = store.create({ title: 'Новый', items: [] })

    expect(created.id).toBeTruthy()
    expect(created.title).toBe('Новый')
    expect(created.items).toEqual([])
    expect(created.createdAt).toBe(created.updatedAt)
    expect(store.findById(created.id)).toEqual(created)
  })

  it('lists newest first', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-08-21T10:00:00.000Z'))

    const store = createTodoStore()
    const older = store.create({ title: 'Старый', items: [] })

    vi.setSystemTime(new Date('2026-08-21T10:00:01.000Z'))
    const newer = store.create({ title: 'Новый', items: [] })

    vi.useRealTimers()

    expect(store.list().map((todo) => todo.id)).toEqual([newer.id, older.id])
  })

  it('updates title and items and refreshes updatedAt', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-08-21T10:00:00.000Z'))

    const store = createTodoStore()
    const created = store.create({ title: 'До', items: [] })

    vi.setSystemTime(new Date('2026-08-21T10:00:01.000Z'))

    const updated = store.update(created.id, {
      title: 'После',
      items: [{ id: '1', text: 'Пункт', done: true }],
    })

    vi.useRealTimers()

    expect(updated).toMatchObject({
      id: created.id,
      title: 'После',
      createdAt: created.createdAt,
      items: [{ id: '1', text: 'Пункт', done: true }],
    })
    expect(updated?.updatedAt).toBe('2026-08-21T10:00:01.000Z')
    expect(updated?.createdAt).toBe('2026-08-21T10:00:00.000Z')
  })

  it('returns undefined when updating or finding a missing id', () => {
    const store = createTodoStore()

    expect(store.findById('missing')).toBeUndefined()
    expect(store.update('missing', { title: 'Нет', items: [] })).toBeUndefined()
    expect(store.remove('missing')).toBe(false)
  })

  it('removes a todo', () => {
    const store = createTodoStore()
    const created = store.create({ title: 'Удалить', items: [] })

    expect(store.remove(created.id)).toBe(true)
    expect(store.findById(created.id)).toBeUndefined()
    expect(store.list()).toEqual([])
  })

  it('seeds lists with Покупки first', () => {
    const store = createTodoStore({ seed: true })
    const titles = store.list().map((todo) => todo.title)

    expect(titles.slice(0, 3)).toEqual(['Покупки', 'Дом', 'Без пунктов'])
    expect(titles).toContain('Много пунктов')
    expect(store.list().find((todo) => todo.title === 'Много пунктов')?.items.length).toBeGreaterThan(20)
    expect(titles.length).toBeGreaterThan(10)
    expect(store.list()[0]?.items).toHaveLength(3)
  })

  it('keeps instances isolated', () => {
    const left = createTodoStore()
    const right = createTodoStore()

    left.create({ title: 'Только слева', items: [] })

    expect(left.list()).toHaveLength(1)
    expect(right.list()).toHaveLength(0)
  })
})
