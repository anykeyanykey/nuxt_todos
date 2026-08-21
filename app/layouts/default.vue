<script setup lang="ts">
const { appName } = useRuntimeConfig().public
</script>

<template>
  <div class="layout">
    <header class="layout__header">
      <NuxtLink class="layout__brand" to="/">{{ appName }}</NuxtLink>
    </header>

    <main class="layout__main">
      <slot />
    </main>
  </div>
</template>

<style lang="scss" scoped>
@use '~/assets/styles/abstracts' as a;

.layout {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  height: 100vh;
  height: 100dvh;
  overflow: hidden;

  &__header {
    padding: max(a.$space-md, env(safe-area-inset-top, 0px)) a.$space-md a.$space-md;
    border-bottom: 1px solid a.$color-border;

    @include a.respond-from('md') {
      padding-inline: a.$space-lg;
    }
  }

  &__brand {
    font-weight: 600;
    color: a.$color-text;
    text-transform: uppercase;
  }

  &__main {
    display: flex;
    flex-direction: column;
    min-height: 0;
    width: 100%;
    max-width: 60rem;
    padding: a.$space-md;
    padding-bottom: max(a.$space-md, env(safe-area-inset-bottom, 0px));
    margin-inline: auto;

    @include a.respond-from('md') {
      padding: a.$space-lg;
    }

    > :slotted(*) {
      flex: 1;
      min-height: 0;
    }
  }
}
</style>
