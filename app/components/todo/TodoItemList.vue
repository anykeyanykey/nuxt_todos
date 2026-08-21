<script setup lang="ts">
import type { TodoDraftErrors, TodoItem } from '#shared/types/todo'
import { t } from '#shared/i18n'
import { createEmptyTodoItem, TODO_ITEMS_MAX } from '#shared/utils/todo'

defineProps<{
  errors?: TodoDraftErrors
}>()

const items = defineModel<TodoItem[]>({ required: true })
const tail = ref(createEmptyTodoItem())

const rows = computed(() => {
  if (items.value.length >= TODO_ITEMS_MAX) {
    return items.value
  }

  const last = items.value.at(-1)

  if (last && !last.text.trim()) {
    return items.value
  }

  return [...items.value, tail.value]
})

const filled = computed(() => items.value.filter((entry) => entry.text.trim()))
const allDone = computed(() => filled.value.length > 0 && filled.value.every((entry) => entry.done))
const canToggleDone = computed(() => filled.value.length > 0)

function toggleDone(): void {
  if (!canToggleDone.value) {
    return
  }

  const next = !allDone.value

  items.value = items.value.map((entry) => {
    if (next && !entry.text.trim()) {
      return entry
    }

    return entry.done === next ? entry : { ...entry, done: next }
  })

  if (!next && tail.value.done) {
    tail.value = { ...tail.value, done: false }
  }
}

function isPlaceholder(id: string): boolean {
  const last = rows.value.at(-1)
  return Boolean(last && last.id === id && !last.text.trim())
}

function remove(id: string): void {
  if (id === tail.value.id) {
    tail.value = createEmptyTodoItem()
    return
  }

  items.value = items.value.filter((entry) => entry.id !== id)
}

function replace(next: TodoItem): void {
  if (next.id === tail.value.id) {
    if (next.text.trim() && items.value.length < TODO_ITEMS_MAX) {
      items.value = [...items.value, next]
      tail.value = createEmptyTodoItem()
      return
    }

    tail.value = next
    return
  }

  items.value = items.value.map((entry) => (entry.id === next.id ? next : entry))
}
</script>

<template>
  <div class="todo-item-list">
    <header class="todo-item-list__head">
      <h2 class="todo-item-list__title">{{ t('form.itemsHeading') }}</h2>
      <UiButton :disabled="!canToggleDone" @click="toggleDone">
        {{ allDone ? t('item.clearDone') : t('item.checkAll') }}
      </UiButton>
    </header>

    <div class="todo-item-list__rows">
      <p v-if="errors?.list" class="todo-item-list__error">{{ errors.list }}</p>

      <TodoItem
        v-for="entry in rows"
        :key="entry.id"
        :model-value="entry"
        :error="errors?.items?.[entry.id]"
        :deletable="!isPlaceholder(entry.id)"
        @update:model-value="replace"
        @remove="remove(entry.id)"
      />
    </div>
  </div>
</template>

<style lang="scss" scoped>
@use '~/assets/styles/abstracts' as a;

.todo-item-list {
  display: flex;
  flex-direction: column;
  gap: a.$space-md;
  flex: 1;
  min-height: 0;

  &__head {
    @include a.list-head;
  }

  &__title {
    font-size: 1.5rem;
  }

  &__rows {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: a.$space-sm;
    @include a.scroll-area;
  }

  &__error {
    color: a.$color-danger;
  }
}
</style>
