<script setup lang="ts">
/**
 * Hooks into page:loading:start/end. Awaited setup (e.g. the todo editor)
 * keeps the previous view on screen; this is what tells the user why.
 */
const { isLoading, progress } = useLoadingIndicator({
  duration: 2000,
  // Skip the bar for instant routes like /todos/new; still catch a real fetch.
  throttle: 80,
})
</script>

<template>
  <Teleport to="body">
    <div
      v-if="isLoading"
      class="nav-indicator"
      role="progressbar"
      aria-busy="true"
      aria-valuemin="0"
      aria-valuemax="100"
      :aria-valuenow="Math.round(progress)"
    >
      <div class="nav-indicator__bar" :style="{ width: `${progress}%` }" />
      <div class="nav-indicator__veil" />
    </div>
  </Teleport>
</template>

<style lang="scss" scoped>
@use '~/assets/styles/abstracts' as a;

.nav-indicator {
  position: fixed;
  inset: 0;
  z-index: a.$z-nav;
  pointer-events: none;

  &__bar {
    position: absolute;
    top: 0;
    left: 0;
    height: 3px;
    background-color: a.$color-accent;
    pointer-events: none;
  }

  &__veil {
    height: 100%;
    background-color: rgb(0 0 0 / 35%);
    pointer-events: auto;
    cursor: progress;
  }
}

@media (prefers-reduced-motion: reduce) {
  .nav-indicator__bar {
    transition: none;
  }
}
</style>
