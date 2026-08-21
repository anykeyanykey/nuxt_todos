<script setup lang="ts">
import type { TodoItem, TodoItemErrors } from '#shared/types/todo'
import { t } from '#shared/i18n'
import { TODO_TEXT_MAX_LENGTH } from '#shared/utils/todo'

withDefaults(
  defineProps<{
    error?: TodoItemErrors
    /** Trailing empty row is a placeholder, not an item. */
    deletable?: boolean
  }>(),
  { deletable: true },
)

defineEmits<{
  remove: []
}>()

const item = defineModel<TodoItem>({ required: true })

const done = computed({
  get: () => item.value.done,
  set: (value) => {
    item.value = { ...item.value, done: value }
  },
})

const text = computed({
  get: () => item.value.text,
  set: (value) => {
    item.value = { ...item.value, text: value }
  },
})
</script>

<template>
  <div class="todo-item" :class="{ 'todo-item--done': item.done, 'todo-item--with-remove': deletable }">
    <div class="todo-item__check">
      <UiCheckbox v-model="done" hide-label :label="t('item.done')" />
    </div>

    <div class="todo-item__text">
      <UiTextArea
        v-model="text"
        :error="error?.text"
        :maxlength="TODO_TEXT_MAX_LENGTH"
        :rows="1"
        :placeholder="t('item.placeholder')"
        :aria-label="t('item.textAria')"
      />
    </div>

    <UiTooltip v-if="deletable" align="end" :label="t('common.delete')">
      <UiButton square :aria-label="t('item.removeAria')" @click="$emit('remove')">
        <UiIcon name="trash" />
      </UiButton>
    </UiTooltip>
  </div>
</template>

<style lang="scss" scoped>
@use '~/assets/styles/abstracts' as a;

.todo-item {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: a.$space-sm a.$space-md;
  align-items: start;
  padding: a.$focus-ring-outset;

  &--with-remove {
    @include a.respond-from('sm') {
      grid-template-columns: auto 1fr auto;
    }
  }

  &--done {
    :deep(.ui-text-area) {
      color: a.$color-text-muted;
      text-decoration: line-through;
    }
  }

  &__check {
    // Line up the box with the first line of the textarea, not the field chrome.
    padding-top: calc(a.$space-sm + 0.2rem);
  }

  &__text {
    min-width: 0;
  }

  > .ui-tooltip {
    grid-column: 2;
    justify-self: end;

    @include a.respond-from('sm') {
      grid-column: auto;
    }
  }
}
</style>
