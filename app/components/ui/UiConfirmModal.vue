<script setup lang="ts">
import { t } from '#shared/i18n'

const props = withDefaults(
  defineProps<{
    message: string
    title?: string
    confirmLabel?: string
    cancelLabel?: string
    /** Paints the confirm button red for destructive answers. */
    danger?: boolean
    pending?: boolean
  }>(),
  { danger: false, pending: false },
)

const emit = defineEmits<{ confirm: []; cancel: [] }>()

const open = defineModel<boolean>('open', { required: true })

const heading = computed(() => props.title ?? t('common.confirm'))
const confirmText = computed(() => props.confirmLabel ?? t('common.yes'))
const cancelText = computed(() => props.cancelLabel ?? t('common.cancel'))

/** Esc, backdrop and the close button all mean "no". */
function cancel(): void {
  open.value = false
  emit('cancel')
}
</script>

<template>
  <UiModal v-model:open="open" :title="heading" @close="emit('cancel')">
    <p class="ui-confirm-modal__message">{{ message }}</p>

    <template #footer>
      <!-- Cancel takes the initial focus: safer default for destructive answers. -->
      <UiButton data-autofocus="true" :disabled="pending" @click="cancel">{{ cancelText }}</UiButton>
      <UiButton
        :variant="danger ? 'danger' : 'accent'"
        :disabled="pending"
        @click="emit('confirm')"
      >
        {{ pending ? t('common.wait') : confirmText }}
      </UiButton>
    </template>
  </UiModal>
</template>

<style lang="scss" scoped>
@use '~/assets/styles/abstracts' as a;

.ui-confirm-modal__message {
  color: a.$color-text-muted;
}
</style>
