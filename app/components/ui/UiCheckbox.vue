<script setup lang="ts">
defineOptions({ inheritAttrs: false })

withDefaults(
  defineProps<{
    label: string
    hint?: string
    error?: string
    disabled?: boolean
    /** Keep the <label> for assistive tech, hide it when the control already has a visual counterpart. */
    hideLabel?: boolean
  }>(),
  { disabled: false, hideLabel: false },
)

const model = defineModel<boolean>({ default: false })
</script>

<template>
  <!-- UiField without a `label` renders no label of its own, so the checkbox
       can place one next to the box while reusing the hint and error slots. -->
  <UiField :hint="hint" :error="error">
    <template #default="field">
      <span class="ui-checkbox">
        <input
          v-bind="$attrs"
          :id="field.id"
          v-model="model"
          class="ui-checkbox__control"
          type="checkbox"
          :disabled="disabled"
          :aria-invalid="field.invalid || undefined"
          :aria-describedby="field.describedBy"
        >
        <label
          class="ui-checkbox__label"
          :class="{ 'ui-checkbox__label--hidden': hideLabel }"
          :for="field.id"
        >
          {{ label }}
        </label>
      </span>
    </template>
  </UiField>
</template>

<style lang="scss" scoped>
@use '~/assets/styles/abstracts' as a;

.ui-checkbox {
  display: flex;
  gap: a.$space-sm;
  align-items: center;
  position: relative;

  &__control {
    @include a.control-surface;

    // Drop the native box but keep the native element: semantics, Space key
    // and form participation come for free.
    appearance: none;
    flex: none;
    width: 1.25rem;
    height: 1.25rem;
    cursor: pointer;
    // Dark-on-dark control-surface is invisible; empty box needs a readable edge.
    background-color: transparent;
    border-color: a.$color-text-muted;
    // radius-md would round an 18px box into a circle.
    border-radius: a.$radius-sm;

    &[aria-invalid='true'] {
      border-color: a.$color-danger;
    }

    &:checked {
      background-image: url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path fill="none" stroke="%2307120c" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" d="M3.5 8.5 6.5 11.5 12.5 5.5"/></svg>');
      background-repeat: no-repeat;
      background-position: center;
      background-size: 0.75rem;
      background-color: a.$color-accent;
      border-color: a.$color-accent;
    }

    &:disabled {
      cursor: not-allowed;
    }
  }

  &__label {
    cursor: pointer;

    &--hidden {
      @include a.sr-only;
    }
  }

  &:has(&__control:disabled) &__label {
    cursor: not-allowed;
    opacity: 0.6;
  }
}
</style>
