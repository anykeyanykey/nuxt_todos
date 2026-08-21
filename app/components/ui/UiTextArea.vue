<script setup lang="ts">
defineOptions({ inheritAttrs: false })

withDefaults(
  defineProps<{
    label?: string
    hint?: string
    error?: string
    placeholder?: string
    rows?: number
    disabled?: boolean
    required?: boolean
  }>(),
  { rows: 4, disabled: false, required: false },
)

const model = defineModel<string>({ default: '' })
</script>

<template>
  <UiField :label="label" :hint="hint" :error="error" :required="required">
    <template #default="field">
      <textarea
        v-bind="$attrs"
        :id="field.id"
        v-model="model"
        class="ui-text-area"
        :placeholder="placeholder"
        :rows="rows"
        :disabled="disabled"
        :required="required"
        :aria-invalid="field.invalid || undefined"
        :aria-describedby="field.describedBy"
      />
    </template>
  </UiField>
</template>

<style lang="scss" scoped>
@use '~/assets/styles/abstracts' as a;

.ui-text-area {
  @include a.control-surface;

  width: 100%;
  padding: a.$space-sm;
  // Horizontal resize would break the form layout.
  resize: vertical;

  &::placeholder {
    color: a.$color-text-muted;
  }

  &[aria-invalid='true'] {
    border-color: a.$color-danger;
  }
}
</style>
