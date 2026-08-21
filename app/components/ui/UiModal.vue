<script setup lang="ts">
import { t } from '#shared/i18n'

const props = withDefaults(
  defineProps<{
    title?: string
    /** `alertdialog` for messages that interrupt the user, e.g. errors. */
    role?: 'dialog' | 'alertdialog'
    closeOnBackdrop?: boolean
    closeOnEsc?: boolean
    showClose?: boolean
  }>(),
  { role: 'dialog', closeOnBackdrop: true, closeOnEsc: true, showClose: true },
)

/** Emitted only on user-initiated dismissal, not when the parent closes it. */
const emit = defineEmits<{ close: [] }>()

const open = defineModel<boolean>('open', { required: true })

const panel = ref<HTMLElement>()
const titleId = useId()
const bodyId = useId()

const { focusInitial } = useFocusTrap(panel, open)
useBodyScrollLock(open)

let pressedBackdrop = false

function dismiss(): void {
  open.value = false
  emit('close')
}

function onBackdropMousedown(event: MouseEvent): void {
  pressedBackdrop = event.target === event.currentTarget
}

function onBackdropClick(event: MouseEvent): void {
  // Both press and release must land on the backdrop: otherwise selecting text
  // inside the panel and releasing outside would close the modal.
  if (props.closeOnBackdrop && pressedBackdrop && event.target === event.currentTarget) {
    dismiss()
  }
}

function onEsc(): void {
  if (props.closeOnEsc) {
    dismiss()
  }
}
</script>

<template>
  <Teleport to="body">
    <Transition name="ui-modal" @after-enter="focusInitial">
      <div
        v-if="open"
        class="ui-modal"
        @mousedown="onBackdropMousedown"
        @click="onBackdropClick"
        @keydown.esc="onEsc"
      >
        <div
          ref="panel"
          class="ui-modal__panel"
          :role="role"
          aria-modal="true"
          :aria-labelledby="title ? titleId : undefined"
          :aria-describedby="bodyId"
          tabindex="-1"
        >
          <header v-if="title || showClose" class="ui-modal__header">
            <h2 v-if="title" :id="titleId" class="ui-modal__title">{{ title }}</h2>
            <button
              v-if="showClose"
              class="ui-modal__close"
              type="button"
              :aria-label="t('common.close')"
              @click="dismiss"
            >
              &times;
            </button>
          </header>

          <div :id="bodyId" class="ui-modal__body">
            <slot />
          </div>

          <footer v-if="$slots.footer" class="ui-modal__footer">
            <slot name="footer" />
          </footer>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style lang="scss" scoped>
@use '~/assets/styles/abstracts' as a;

.ui-modal {
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: stretch;
  height: 100vh;
  height: 100dvh;
  padding: 0;
  background-color: rgb(0 0 0 / 60%);
  position: fixed;
  inset: 0;
  z-index: a.$z-modal;

  @include a.respond-from('md') {
    justify-content: center;
    align-items: center;
    padding: a.$space-md;
  }

  &__panel {
    display: grid;
    grid-template-rows: auto minmax(0, auto) auto;
    gap: a.$space-md;
    width: 100%;
    max-height: 90vh;
    max-height: 90dvh;
    padding: a.$space-md;
    padding-bottom: max(a.$space-md, env(safe-area-inset-bottom, 0px));
    overflow: hidden;
    overscroll-behavior: contain;
    background-color: a.$color-surface;
    border: 1px solid a.$color-border;
    border-bottom: none;
    border-radius: a.$radius-md a.$radius-md 0 0;

    @include a.respond-from('md') {
      max-width: min(28rem, 100vw - 2 * a.$space-md);
      max-width: min(28rem, 100dvw - 2 * a.$space-md);
      max-height: calc(100vh - 2 * a.$space-md);
      max-height: calc(100dvh - 2 * a.$space-md);
      padding-bottom: a.$space-md;
      border-bottom: 1px solid a.$color-border;
      border-radius: a.$radius-md;
    }

    &:focus-visible,
    &.is-focus-visible {
      outline: a.$focus-ring-width solid a.$color-accent;
      outline-offset: a.$focus-ring-offset;
    }
  }

  &__header {
    display: flex;
    gap: a.$space-md;
    align-items: start;
    justify-content: space-between;
  }

  &__title {
    font-size: 1.125rem;
  }

  &__body {
    @include a.scroll-area;
  }

  &__close {
    padding: 0 a.$space-xs;
    margin-inline-start: auto;
    font-size: 1.5rem;
    line-height: 1;
    color: a.$color-text-muted;
    cursor: pointer;
    background: none;
    border: none;
    border-radius: a.$radius-md;

    @include a.tap-target;

    &:hover {
      color: a.$color-text;
    }

    &:focus-visible,
    &.is-focus-visible {
      outline: a.$focus-ring-width solid a.$color-accent;
      outline-offset: a.$focus-ring-offset;
    }
  }

  &__footer {
    display: flex;
    flex-direction: column;
    gap: a.$space-sm;

    :deep(.ui-button) {
      width: 100%;
    }

    @include a.respond-from('md') {
      flex-direction: row;
      flex-wrap: wrap;
      justify-content: flex-end;

      :deep(.ui-button) {
        width: auto;
      }
    }
  }
}

.ui-modal-enter-active,
.ui-modal-leave-active {
  transition: opacity 150ms ease;

  .ui-modal__panel {
    transition: transform 150ms ease;
  }
}

.ui-modal-enter-from,
.ui-modal-leave-to {
  opacity: 0;

  .ui-modal__panel {
    transform: translateY(100%);

    @include a.respond-from('md') {
      transform: scale(0.97);
    }
  }
}

@media (prefers-reduced-motion: reduce) {
  .ui-modal-enter-active,
  .ui-modal-leave-active {
    transition-duration: 1ms;

    .ui-modal__panel {
      transition-duration: 1ms;
    }
  }
}
</style>
