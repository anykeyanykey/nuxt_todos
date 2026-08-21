<script setup lang="ts">
import type { Todo, TodoItem } from '#shared/types/todo'
import { t } from '#shared/i18n'
import { compactTodoItems, countCompleted, groupCatalog } from '#shared/utils/todo'

const PREVIEW_LIMIT = 3

interface CatalogCard {
  todo: Todo
  preview: TodoItem[]
  progress?: { done: number; total: number }
}

const props = defineProps<{
  items: Todo[]
  removingId?: string
}>()

defineEmits<{
  remove: [id: string]
}>()

const sections = computed(() => {
  const { open, done } = groupCatalog(props.items)
  const next: { id: string; heading?: string; items: CatalogCard[]; complete: boolean }[] = []

  if (open.length) {
    next.push({ id: 'open', items: open.map(toCard), complete: false })
  }

  if (done.length) {
    next.push({ id: 'done', heading: t('catalog.doneHeading'), items: done.map(toCard), complete: true })
  }

  return next
})

function toCard(todo: Todo): CatalogCard {
  const items = compactTodoItems(todo.items)

  return {
    todo,
    preview: items.slice(0, PREVIEW_LIMIT),
    progress: items.length ? { done: countCompleted(items), total: items.length } : undefined,
  }
}
</script>

<template>
  <div class="todo-catalog">
    <section v-for="section in sections" :key="section.id" class="todo-catalog__section">
      <h2 v-if="section.heading" class="todo-catalog__heading">{{ section.heading }}</h2>

      <ul class="todo-list">
        <li
          v-for="card in section.items"
          :key="card.todo.id"
          class="todo-list__item"
          :class="{ 'todo-list__item--done': section.complete }"
        >
          <NuxtLink class="todo-list__body" :to="`/todos/${card.todo.id}`">
            <span class="todo-list__title">{{ card.todo.title }}</span>
            <ul v-if="card.preview.length" class="todo-list__preview">
              <li
                v-for="entry in card.preview"
                :key="entry.id"
                class="todo-list__preview-item"
                :class="{ 'todo-list__preview-item--done': entry.done }"
              >
                {{ entry.text }}
              </li>
            </ul>
            <p v-else class="todo-list__empty">{{ t('catalog.noItems') }}</p>
          </NuxtLink>

          <UiTooltip
            class="todo-list__remove"
            align="end"
            :label="removingId === card.todo.id ? t('common.deleting') : t('common.delete')"
          >
            <UiButton
              square
              :disabled="removingId === card.todo.id"
              :aria-label="removingId === card.todo.id ? t('common.deleting') : t('common.delete')"
              @click="$emit('remove', card.todo.id)"
            >
              <UiIcon name="trash" />
            </UiButton>
          </UiTooltip>

          <span
            v-if="card.progress"
            class="todo-list__count"
            :aria-label="t('catalog.progress', card.progress)"
          >
            {{ card.progress.done }}/{{ card.progress.total }}
          </span>
        </li>
      </ul>
    </section>
  </div>
</template>

<style lang="scss" scoped>
@use '~/assets/styles/abstracts' as a;

.todo-catalog {
  display: grid;
  gap: a.$space-md;

  &__heading {
    margin-bottom: a.$space-sm;
    font-size: 1rem;
    color: a.$color-text-muted;
  }
}

.todo-list {
  display: grid;
  gap: a.$space-sm;

  &__item {
    display: grid;
    grid-template-columns: 1fr;
    gap: a.$space-sm;
    align-items: center;
    padding: a.$space-md;
    background-color: a.$color-surface;
    border: 1px solid a.$color-border;
    border-radius: a.$radius-md;
    position: relative;

    @include a.respond-from('sm') {
      grid-template-columns: 1fr auto;
      align-items: start;
    }

    &--done {
      .todo-list__title {
        color: a.$color-text-muted;
        text-decoration: line-through;
      }
    }
  }

  &__body {
    display: grid;
    gap: a.$space-xs;
    min-width: 0;
    color: inherit;
    text-decoration: none;

    &:hover {
      text-decoration: none;
    }
  }

  &__title {
    font-weight: 600;
    color: a.$color-text;

    &:hover {
      text-decoration: none;
    }
  }

  &__remove {
    justify-self: end;
  }

  &__preview {
    display: grid;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  &__preview-item,
  &__empty {
    overflow: hidden;
    font-size: 0.8rem;
    color: a.$color-text-muted;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__preview-item--done {
    text-decoration: line-through;
  }

  &__count {
    color: a.$color-text-muted;
    font-size: 0.75rem;
    font-variant-numeric: tabular-nums;
    line-height: 1;
    pointer-events: none;
    position: absolute;
    left: a.$space-md;
    bottom: a.$space-md;

    @include a.respond-from('sm') {
      right: a.$space-md;
      left: auto;
    }
  }
}
</style>
