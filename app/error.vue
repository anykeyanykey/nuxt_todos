<script setup lang="ts">
import type { NuxtError } from '#app'
import { t } from '#shared/i18n'

const props = defineProps<{ error: NuxtError }>()

const title = computed(() =>
  props.error.statusCode === 404 ? t('errorPage.notFound') : t('errorPage.generic'),
)

useHead({ title })
</script>

<template>
  <div class="error-page">
    <p class="error-page__code">{{ error.statusCode }}</p>
    <h1 class="error-page__title">{{ title }}</h1>
    <p v-if="error.statusMessage" class="error-page__message">{{ error.statusMessage }}</p>
    <button class="error-page__action" type="button" @click="clearError({ redirect: '/' })">
      {{ t('errorPage.back') }}
    </button>
  </div>
</template>

<style lang="scss" scoped>
@use '~/assets/styles/abstracts' as a;

.error-page {
  @include a.flex-center;

  flex-direction: column;
  gap: a.$space-sm;
  min-height: 100vh;
  min-height: 100dvh;
  padding: a.$space-lg;
  padding-bottom: max(a.$space-lg, env(safe-area-inset-bottom, 0px));
  text-align: center;

  &__code {
    font-size: 3rem;
    font-weight: 700;
    color: a.$color-accent;
  }

  &__title {
    font-size: 1.5rem;
  }

  &__message {
    color: a.$color-text-muted;
  }

  &__action {
    @include a.tap-target;

    padding: a.$space-sm a.$space-md;
    margin-top: a.$space-sm;
    color: a.$color-on-accent;
    cursor: pointer;
    background-color: a.$color-accent;
    border: none;
    border-radius: a.$radius-md;
  }
}
</style>
