<script setup lang="ts">
withDefaults(
  defineProps<{
    label: string
    shortcut?: string
    align?: 'center' | 'start' | 'end'
  }>(),
  { align: 'center' },
)
</script>

<template>
  <span class="ui-tooltip" :class="`ui-tooltip--${align}`">
    <slot />
    <span role="tooltip" class="ui-tooltip__bubble">
      <span>{{ label }}</span>
      <kbd v-if="shortcut" class="ui-tooltip__key">{{ shortcut }}</kbd>
    </span>
  </span>
</template>

<style lang="scss" scoped>
@use '~/assets/styles/abstracts' as a;

.ui-tooltip {
  display: inline-flex;
  position: relative;

  &__bubble {
    display: none;
    gap: a.$space-sm;
    align-items: center;
    max-width: 16rem;
    padding: a.$space-xs a.$space-sm;
    color: a.$color-text;
    font-size: 0.8rem;
    line-height: 1.3;
    white-space: nowrap;
    background-color: a.$color-bg;
    border: 1px solid a.$color-border;
    border-radius: a.$radius-sm;
    box-shadow: 0 8px 24px rgb(0 0 0 / 35%);
    position: absolute;
    bottom: calc(100% + #{a.$space-xs});
    left: 50%;
    z-index: a.$z-tooltip;
    pointer-events: none;
    transform: translateX(-50%);
  }

  &--start &__bubble {
    left: 0;
    transform: none;
  }

  &--end &__bubble {
    left: auto;
    right: 0;
    transform: none;
  }

  &__key {
    padding: 0.1em 0.4em;
    font-family: inherit;
    font-size: 0.75rem;
    color: a.$color-text-muted;
    background-color: a.$color-surface;
    border: 1px solid a.$color-border;
    border-radius: a.$radius-sm;
  }

  &:hover &__bubble,
  &:focus-within &__bubble {
    display: flex;
  }
}

@media (hover: none) {
  .ui-tooltip:hover .ui-tooltip__bubble {
    display: none;
  }

  .ui-tooltip:focus-within .ui-tooltip__bubble {
    display: flex;
  }
}
</style>
