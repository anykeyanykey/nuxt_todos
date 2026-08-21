<script setup lang="ts">
import type { TodoDraft, TodoDraftErrors } from '#shared/types/todo'
import { t } from '#shared/i18n'
import { TODO_TITLE_MAX_LENGTH } from '#shared/utils/todo'
import { shortcutMod, shortcutRedo, shortcutUndo } from '~/utils/shortcut'

const props = withDefaults(
  defineProps<{
    errors?: TodoDraftErrors
    saving?: boolean
    removing?: boolean
    submitLabel?: string
    /** Existing todos can be deleted; a new draft has nothing to remove. */
    deletable?: boolean
    /** Create mode always shows the title field; edit mode can hide it. */
    showTitle?: boolean
    canUndo?: boolean
    canRedo?: boolean
  }>(),
  {
    errors: () => ({}),
    saving: false,
    removing: false,
    submitLabel: undefined,
    deletable: false,
    showTitle: true,
    canUndo: false,
    canRedo: false,
  },
)

defineEmits<{
  submit: []
  cancel: []
  remove: []
  undo: []
  redo: []
  flushHistory: []
}>()

const draft = defineModel<TodoDraft>({ required: true })
const form = ref<HTMLFormElement>()

const busy = computed(() => props.saving || props.removing)
const submitText = computed(() => props.submitLabel ?? t('common.save'))
const undoShortcut = shortcutUndo()
const redoShortcut = shortcutRedo()
const undoHint = computed(() => t('hint.actionShortcut', { action: t('common.undo'), shortcut: undoShortcut }))
const redoHint = computed(() => t('hint.actionShortcut', { action: t('common.redo'), shortcut: redoShortcut }))

watch(
  () => props.showTitle,
  async (visible, wasVisible) => {
    if (!visible || wasVisible) {
      return
    }

    await nextTick()
    form.value?.querySelector('input')?.focus()
  },
)
</script>

<template>
  <form ref="form" class="todo-form" novalidate @submit.prevent="$emit('submit')" @focusout="$emit('flushHistory')">
    <div class="todo-form__tools">
      <UiTooltip :label="t('common.undo')" :shortcut="undoShortcut" align="start">
        <UiButton
          square
          :disabled="busy || !canUndo"
          :aria-label="undoHint"
          :aria-keyshortcuts="shortcutMod() === '⌘' ? 'Meta+Z' : 'Control+Z'"
          @click="$emit('undo')"
        >
          <UiIcon name="undo" />
        </UiButton>
      </UiTooltip>
      <UiTooltip :label="t('common.redo')" :shortcut="redoShortcut" align="start">
        <UiButton
          square
          :disabled="busy || !canRedo"
          :aria-label="redoHint"
          :aria-keyshortcuts="shortcutMod() === '⌘' ? 'Meta+Shift+Z' : 'Control+Shift+Z'"
          @click="$emit('redo')"
        >
          <UiIcon name="redo" />
        </UiButton>
      </UiTooltip>
    </div>

    <UiInput
      v-if="showTitle"
      v-model="draft.title"
      :label="t('form.titleLabel')"
      required
      autocomplete="off"
      :disabled="busy"
      :error="errors.title"
      :maxlength="TODO_TITLE_MAX_LENGTH"
    />

    <TodoItemList v-model="draft.items" :errors="errors" />

    <div class="todo-form__footer">
      <UiButton
        v-if="deletable"
        class="todo-form__delete"
        variant="danger"
        :disabled="busy"
        @click="$emit('remove')"
      >
        {{ removing ? t('common.deleting') : t('common.delete') }}
      </UiButton>

      <div class="todo-form__actions">
        <UiButton :disabled="busy" @click="$emit('cancel')">{{ t('common.cancel') }}</UiButton>
        <UiButton variant="accent" type="submit" :disabled="busy">
          {{ saving ? t('common.saving') : submitText }}
        </UiButton>
      </div>
    </div>
  </form>
</template>

<style lang="scss" scoped>
@use '~/assets/styles/abstracts' as a;

.todo-form {
  display: flex;
  flex-direction: column;
  flex: 1;
  gap: a.$space-md;
  min-height: 0;

  &__tools {
    display: flex;
    flex-wrap: wrap;
    gap: a.$space-sm;
    overflow: visible;
  }

  &__footer {
    @include a.sticky-action-bar;

    display: flex;
    flex-direction: column;
    gap: a.$space-sm;
    margin-top: auto;

    @include a.respond-from('md') {
      flex-direction: row;
      align-items: center;
    }
  }

  &__delete {
    width: 100%;

    @include a.respond-from('md') {
      width: auto;
      margin-inline-end: auto;
    }
  }

  &__actions {
    display: flex;
    flex-direction: column;
    gap: a.$space-sm;

    :deep(.ui-button) {
      width: 100%;
    }

    @include a.respond-from('md') {
      flex-direction: row;
      margin-inline-start: auto;

      :deep(.ui-button) {
        width: auto;
      }
    }
  }
}
</style>
