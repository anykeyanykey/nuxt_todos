<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    variant?: 'accent' | 'ghost' | 'danger'
    type?: 'button' | 'submit'
    disabled?: boolean
    /** Icon-only: square hit area, no text padding. */
    square?: boolean
    /** Renders a link with the same look as a button. */
    to?: string
  }>(),
  { variant: 'ghost', type: 'button', disabled: false, square: false },
)

const classes = computed(() => [
  'ui-button',
  `ui-button--${props.variant}`,
  { 'ui-button--square': props.square },
])
</script>

<template>
  <NuxtLink v-if="to" :class="classes" :to="to">
    <slot />
  </NuxtLink>
  <button v-else :class="classes" :type="type" :disabled="disabled">
    <slot />
  </button>
</template>

<style lang="scss" scoped>
@use '~/assets/styles/abstracts' as a;

.ui-button {
  @include a.control-surface;
  @include a.tap-target;

  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: a.$space-sm a.$space-md;
  cursor: pointer;
  background: none;

  &:disabled {
    cursor: not-allowed;
  }

  &:hover,
  &:focus-visible {
    text-decoration: none;
  }

  &--square {
    padding: a.$space-sm;
    inline-size: 2.5rem;
    block-size: 2.5rem;

    @media (pointer: coarse) {
      inline-size: 2.75rem;
      block-size: 2.75rem;
    }
  }

  &--accent {
    color: a.$color-on-accent;
    background-color: a.$color-accent;
    border-color: a.$color-accent;
  }

  &--danger {
    color: a.$color-on-accent;
    background-color: a.$color-danger;
    border-color: a.$color-danger;
  }
}
</style>
