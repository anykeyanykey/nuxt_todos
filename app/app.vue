<script setup lang="ts">
const { appName } = useRuntimeConfig().public

useHead({
  titleTemplate: (title?: string) => {
    if (!title || title === appName) {
      return appName
    }

    return `${title} · ${appName}`
  },
})
</script>

<template>
  <NuxtRouteAnnouncer />
  <AppNavigationIndicator />
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>
