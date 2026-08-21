<script setup lang="ts">
// Extra attributes belong on the input itself, not on the field wrapper.
defineOptions({ inheritAttrs: false })

withDefaults(
  defineProps<{
    label?: string
    hint?: string
    error?: string
    type?: 'text' | 'email' | 'password' | 'search' | 'tel' | 'url'
    placeholder?: string
    disabled?: boolean
    required?: boolean
  }>(),
  { type: 'text', disabled: false, required: false },
)

const model = defineModel<string>({ default: '' })
</script>

<template>
  <UiField :label="label" :hint="hint" :error="error" :required="required">
    <template #default="field">
      <input
        v-bind="$attrs"
        :id="field.id"
        v-model="model"
        class="ui-input"
        :type="type"
        :placeholder="placeholder"
        :disabled="disabled"
        :required="required"
        :aria-invalid="field.invalid || undefined"
        :aria-describedby="field.describedBy"
      >
    </template>
  </UiField>
</template>

<style lang="scss" scoped>
@use '~/assets/styles/abstracts' as a;

.ui-input {
  @include a.control-surface;
  @include a.tap-target;

  width: 100%;
  padding: a.$space-sm;

  &::placeholder {
    color: a.$color-text-muted;
  }

  // The invalid state is already in the DOM for assistive tech, so it doubles
  // as the styling hook instead of a parallel modifier class.
  &[aria-invalid='true'] {
    border-color: a.$color-danger;
  }
}
</style>
