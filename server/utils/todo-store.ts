import type { Todo, TodoDraft } from '#shared/types/todo'
import { createEmptyTodoItem } from '#shared/utils/todo'

function nowIso(): string {
  return new Date().toISOString()
}

function makeTodo(draft: TodoDraft, timestamp: string): Todo {
  return { id: crypto.randomUUID(), ...draft, createdAt: timestamp, updatedAt: timestamp }
}

function item(text: string, done = false) {
  return { ...createEmptyTodoItem(), text, done }
}

export interface TodoStore {
  list(): Todo[]
  findById(id: string): Todo | undefined
  create(draft: TodoDraft): Todo
  update(id: string, draft: TodoDraft): Todo | undefined
  remove(id: string): boolean
}

/**
 * In-memory storage stub. Lives behind the same CRUD surface the HTTP API
 * exposes, so swapping it for a database means rewriting this file only.
 */
export function createTodoStore(options: { seed?: boolean } = {}): TodoStore {
  const todos = new Map<string, Todo>()

  const store: TodoStore = {
    list(): Todo[] {
      return [...todos.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    },

    findById(id: string): Todo | undefined {
      return todos.get(id)
    },

    create(draft: TodoDraft): Todo {
      const todo = makeTodo(draft, nowIso())

      todos.set(todo.id, todo)

      return todo
    },

    update(id: string, draft: TodoDraft): Todo | undefined {
      const current = todos.get(id)

      if (!current) {
        return undefined
      }

      const updated: Todo = { ...current, ...draft, updatedAt: nowIso() }

      todos.set(id, updated)

      return updated
    },

    remove(id: string): boolean {
      return todos.delete(id)
    },
  }

  if (options.seed) {
    seed(todos)
  }

  return store
}

function seed(todos: Map<string, Todo>): void {
  const drafts: TodoDraft[] = [
    {
      title: 'Покупки',
      items: [item('Молоко', true), item('Хлеб'), item('Кофе')],
    },
    {
      title: 'Дом',
      items: [item('Починить кран'), item('Протереть пыль', true)],
    },
    {
      title: 'Без пунктов',
      items: [],
    },
    {
      title: 'Много пунктов',
      items: Array.from({ length: 24 }, (_, index) =>
        item(`Пункт ${index + 1}: проверить, как список ведёт себя при прокрутке`, index % 4 === 0),
      ),
    },
    {
      title: 'Работа',
      items: [item('Ответить на письма', true), item('Подготовить отчёт'), item('Созвон в 16:00')],
    },
    {
      title: 'Спорт',
      items: [item('Пробежка 5 км'), item('Растяжка', true)],
    },
    {
      title: 'Книги',
      items: [item('Дочитать главу 8'), item('Вернуть книгу в библиотеку')],
    },
    {
      title: 'Путешествие',
      items: [item('Билеты'), item('Отель'), item('Страховка'), item('Собрать аптечку')],
    },
    {
      title: 'Авто',
      items: [item('Записаться на ТО'), item('Помыть машину', true)],
    },
    {
      title: 'Семья',
      items: [item('Позвонить родителям'), item('Подарок на день рождения')],
    },
    {
      title: 'Финансы',
      items: [item('Оплатить коммуналку', true), item('Перевести на вклад')],
    },
    {
      title: 'Учёба',
      items: [item('Конспект по Vue'), item('Домашнее задание'), item('Повторить TypeScript')],
    },
    {
      title: 'Кухня',
      items: [item('Заказать продукты'), item('Приготовить борщ')],
    },
    {
      title: 'Дача',
      items: [item('Полить грядки'), item('Покрасить забор'), item('Собрать клубнику', true)],
    },
    {
      title: 'Здоровье',
      items: [item('Записаться к врачу'), item('Анализы')],
    },
    {
      title: 'Фильмы',
      items: [item('Досмотреть сериал', true), item('Выбрать кино на выходные', true)],
    },
    {
      title: 'Подарки',
      items: [item('Список на Новый год', true)],
    },
    {
      title: 'Ремонт',
      items: [item('Купить краску'), item('Заказать двери'), item('Вызвать электрика')],
    },
    {
      title: 'Идеи',
      items: [],
    },
  ]

  // Spaced timestamps keep the seeded order stable: without them all lists
  // land in the same millisecond and the catalog sorts arbitrarily.
  const base = Date.now()

  drafts.forEach((draft, index) => {
    const todo = makeTodo(draft, new Date(base - index * 60_000).toISOString())

    todos.set(todo.id, todo)
  })
}

export const todoStore = createTodoStore({ seed: true })
