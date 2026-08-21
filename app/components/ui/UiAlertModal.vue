<script setup lang="ts">
import { t } from '#shared/i18n'

const props = defineProps<{
  message: string
  title?: string
  actionLabel?: string
}>()

const open = defineModel<boolean>('open', { required: true })

const heading = computed(() => props.title ?? t('common.error'))
const action = computed(() => props.actionLabel ?? t('common.ok'))
</script>

<template>
  <UiModal v-model:open="open" :title="heading" role="alertdialog">
    <p class="ui-alert-modal__message">{{ message }}</p>

    <template #footer>
      <UiButton data-autofocus="true" variant="accent" @click="open = false">{{ action }}</UiButton>
    </template>
  </UiModal>
</template>

<style lang="scss" scoped>
@use '~/assets/styles/abstracts' as a;

.ui-alert-modal__message {
  color: a.$color-text-muted;
}
</style>
