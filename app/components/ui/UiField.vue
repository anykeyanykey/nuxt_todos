<script setup lang="ts">
const props = defineProps<{
  label?: string
  hint?: string
  error?: string
  required?: boolean
}>()

const controlId = useId()
const hintId = useId()
const errorId = useId()

/**
 * Hands the generated ids to the control so the label points at it and
 * assistive tech reads the hint and the error.
 */
const describedBy = computed(() => {
  const ids = [props.hint ? hintId : undefined, props.error ? errorId : undefined].filter(Boolean)

  return ids.length ? ids.join(' ') : undefined
})

defineSlots<{
  default: (props: { id: string; describedBy?: string; invalid: boolean }) => unknown
}>()
</script>

<template>
  <div class="ui-field">
    <label v-if="label" class="ui-field__label" :for="controlId">
      {{ label }}<span v-if="required" aria-hidden="true">&nbsp;*</span>
    </label>

    <slot :id="controlId" :described-by="describedBy" :invalid="Boolean(error)" />

    <p v-if="hint" :id="hintId" class="ui-field__hint">{{ hint }}</p>
    <p v-if="error" :id="errorId" class="ui-field__error">{{ error }}</p>
  </div>
</template>

<style lang="scss" scoped>
@use '~/assets/styles/abstracts' as a;

.ui-field {
  display: grid;
  gap: a.$space-xs;

  &__label {
    font-size: 0.85rem;
    color: a.$color-text-muted;
  }

  &__hint {
    font-size: 0.8rem;
    color: a.$color-text-muted;
  }

  &__error {
    font-size: 0.8rem;
    color: a.$color-danger;
  }
}
</style>
