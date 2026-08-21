<script setup lang="ts">
withDefaults(
  defineProps<{
    name: 'undo' | 'redo' | 'trash' | 'edit'
  }>(),
  {},
)
</script>

<template>
  <svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path
      v-if="name === 'undo'"
      d="M9 14 4 9l5-5"
    />
    <path
      v-if="name === 'undo'"
      d="M4 9h10.5a5.5 5.5 0 1 1 0 11H13"
    />
    <path
      v-if="name === 'redo'"
      d="m15 14 5-5-5-5"
    />
    <path
      v-if="name === 'redo'"
      d="M20 9H9.5a5.5 5.5 0 1 0 0 11H11"
    />
    <path
      v-if="name === 'trash'"
      d="M4 7h16"
    />
    <path
      v-if="name === 'trash'"
      d="M10 11v6"
    />
    <path
      v-if="name === 'trash'"
      d="M14 11v6"
    />
    <path
      v-if="name === 'trash'"
      d="M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12"
    />
    <path
      v-if="name === 'edit'"
      d="M12 20h9"
    />
    <path
      v-if="name === 'edit'"
      d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"
    />
  </svg>
</template>

<style lang="scss" scoped>
.ui-icon {
  display: block;
  width: 1.25rem;
  height: 1.25rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}
</style>
