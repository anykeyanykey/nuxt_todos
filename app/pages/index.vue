<script setup lang="ts">
import { NEW_TODO_ID } from '#shared/utils/todo'
import { t } from '#shared/i18n'

const repository = useTodoRepository()

// Not awaited: in SPA mode a suspended setup would leave the screen blank,
// so the page renders immediately and reports its own loading state.
const { data: todos, status, error, refresh } = useAsyncData('todos', () => repository.list(), {
  default: () => [],
})

const candidateId = ref<string>()
const removing = ref(false)
const removeError = ref<string>()

// The modals derive their visibility from the data they show, so there is no
// second flag that could fall out of sync.
const confirmOpen = computed({
  get: () => candidateId.value !== undefined,
  set: (value) => {
    if (!value) {
      candidateId.value = undefined
    }
  },
})

const errorOpen = computed({
  get: () => removeError.value !== undefined,
  set: (value) => {
    if (!value) {
      removeError.value = undefined
    }
  },
})

const candidateTitle = computed(
  () => todos.value.find((todo) => todo.id === candidateId.value)?.title ?? '',
)

useTodoSync((event) => {
  if (event.type === 'deleted' && event.id === candidateId.value) {
    candidateId.value = undefined
  }

  void refresh()
})

useHead({ title: () => t('catalog.title') })

const createTo = `/todos/${NEW_TODO_ID}`

async function remove(): Promise<void> {
  const id = candidateId.value

  if (!id) {
    return
  }

  removing.value = true

  try {
    await repository.remove(id)
    candidateId.value = undefined
    await refresh()
  } catch (failure) {
    candidateId.value = undefined
    removeError.value = toErrorMessage(failure, t('catalog.deleteFailed'))
  } finally {
    removing.value = false
  }
}
</script>

<template>
  <section class="todos">
    <header class="todos__head">
      <h1 class="todos__title">{{ t('catalog.title') }}</h1>
      <UiButton class="todos__create todos__create--head" variant="accent" :to="createTo">
        {{ t('common.create') }}
      </UiButton>
    </header>

    <div class="todos__body">
      <p v-if="status === 'pending'" class="todos__message">{{ t('common.loading') }}</p>
      <p v-else-if="error" class="todos__message todos__message--error">
        {{ t('catalog.loadFailed') }}
      </p>
      <p v-else-if="!todos.length" class="todos__message">
        {{ t('catalog.empty') }}
      </p>

      <TodoList
        v-if="todos.length"
        :items="todos"
        :removing-id="removing ? candidateId : undefined"
        @remove="candidateId = $event"
      />
    </div>

    <UiButton class="todos__create todos__create--foot" variant="accent" :to="createTo">
      {{ t('common.create') }}
    </UiButton>

    <UiConfirmModal
      v-model:open="confirmOpen"
      danger
      :title="t('catalog.deleteTitle')"
      :message="t('catalog.deleteMessage', { title: candidateTitle })"
      :confirm-label="t('common.delete')"
      :pending="removing"
      @confirm="remove"
    />

    <UiAlertModal v-model:open="errorOpen" :message="removeError ?? ''" />
  </section>
</template>

<style lang="scss" scoped>
@use '~/assets/styles/abstracts' as a;

.todos {
  display: flex;
  flex-direction: column;
  gap: a.$space-md;
  flex: 1;
  min-height: 0;

  &__head {
    @include a.list-head;
  }

  &__title {
    font-size: 1.5rem;
  }

  &__body {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: a.$space-md;
    @include a.scroll-area;
  }

  &__create {
    &--head {
      display: none;

      @include a.respond-from('md') {
        display: inline-flex;
      }
    }

    &--foot {
      flex-shrink: 0;
      width: 100%;

      @include a.respond-from('md') {
        display: none;
      }
    }
  }

  &__message {
    color: a.$color-text-muted;

    &--error {
      color: a.$color-danger;
    }
  }
}
</style>
