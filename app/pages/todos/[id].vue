<script setup lang="ts">
import type { Todo } from '#shared/types/todo'
import { t } from '#shared/i18n'
import { isSameDraft, NEW_TODO_ID, toDraft } from '#shared/utils/todo'

definePageMeta({
  // Remount on id change so setup (and its await) runs again instead of
  // a non-blocking watch after the page is already painted.
  key: (route) => String(route.params.id),
})

const route = useRoute()
const router = useRouter()
const repository = useTodoRepository()

const id = computed(() => String(route.params.id))
const isNew = computed(() => id.value === NEW_TODO_ID)

const { data: todo, error, refresh } = await useAsyncData<Todo | undefined>(
  () => `todo:${id.value}`,
  () => (isNew.value ? Promise.resolve(undefined) : repository.getById(id.value)),
  { default: () => undefined },
)

if (error.value) {
  // Direct payload write: a thrown createError during client navigation is
  // swallowed by vue-router as a failed push. throw still stops this setup
  // so the editor never mounts.
  throw showError(createError({ statusCode: 404, statusMessage: t('api.notFound'), fatal: true }))
}

const {
  draft,
  errors,
  saving,
  failure,
  isDirty,
  canUndo,
  canRedo,
  restoreOpen,
  submit,
  undo,
  redo,
  flushHistory,
  acceptRestore,
  abandon,
} = useTodoEditor(todo, id)

const heading = computed(() => {
  if (isNew.value) {
    return t('editor.newTitle')
  }

  return draft.value.title.trim() || t('form.titleLabel')
})

const titleFieldOpen = ref(false)
const showTitleField = computed(() => isNew.value || titleFieldOpen.value)

type Prompt = 'discard' | 'delete' | 'stale'
const prompt = ref<Prompt>()
const removing = ref(false)
const actionError = ref<string>()
const remoteGone = ref(false)

useTodoSync((event) => {
  if (isNew.value) {
    return
  }

  if (event.type === 'deleted' && event.id === id.value) {
    prompt.value = undefined
    abandon()
    remoteGone.value = true
    return
  }

  if (event.type === 'updated' && event.todo.id === id.value) {
    if (!isDirty.value) {
      void refresh()
      return
    }

    if (!isSameDraft(draft.value, toDraft(event.todo))) {
      prompt.value = 'stale'
    }
  }
})

const discardOpen = computed({
  get: () => prompt.value === 'discard',
  set: (value) => {
    if (!value && prompt.value === 'discard') {
      prompt.value = undefined
    }
  },
})

const deleteOpen = computed({
  get: () => prompt.value === 'delete',
  set: (value) => {
    if (!value && prompt.value === 'delete') {
      prompt.value = undefined
    }
  },
})

const staleOpen = computed({
  get: () => prompt.value === 'stale',
  set: (value) => {
    if (!value && prompt.value === 'stale') {
      prompt.value = undefined
    }
  },
})

const goneOpen = computed({
  get: () => remoteGone.value,
  set: (value) => {
    if (!value) {
      remoteGone.value = false
      void router.push('/')
    }
  },
})

const errorOpen = computed({
  get: () => actionError.value !== undefined || failure.value !== undefined,
  set: (value) => {
    if (!value) {
      actionError.value = undefined
      failure.value = undefined
    }
  },
})

useHead({ title: heading })

watch(
  () => errors.value.title,
  (message) => {
    if (message) {
      titleFieldOpen.value = true
    }
  },
)

async function save(): Promise<void> {
  if (await submit()) {
    await router.push('/')
  }
}

function requestCancel(): void {
  if (!isDirty.value) {
    abandon()
    void router.push('/')
    return
  }

  prompt.value = 'discard'
}

function confirmDiscard(): void {
  prompt.value = undefined
  abandon()
  void router.push('/')
}

async function confirmLoadRemote(): Promise<void> {
  prompt.value = undefined
  await refresh()
}

async function confirmDelete(): Promise<void> {
  const current = todo.value

  if (!current) {
    return
  }

  removing.value = true

  try {
    await repository.remove(current.id)
    prompt.value = undefined
    abandon()
    await router.push('/')
  } catch (caught) {
    prompt.value = undefined
    actionError.value = toErrorMessage(caught, t('catalog.deleteFailed'))
  } finally {
    removing.value = false
  }
}
</script>

<template>
  <section class="todo-page">
    <header class="todo-page__head">
      <h1 class="todo-page__title">{{ heading }}</h1>
      <UiTooltip v-if="!isNew && !titleFieldOpen" :label="t('editor.rename')">
        <UiButton
          square
          :disabled="saving || removing"
          :aria-label="t('editor.rename')"
          @click="titleFieldOpen = true"
        >
          <UiIcon name="edit" />
        </UiButton>
      </UiTooltip>
    </header>

    <TodoForm
      v-model="draft"
      :errors="errors"
      :saving="saving"
      :removing="removing"
      :deletable="!isNew"
      :show-title="showTitleField"
      :can-undo="canUndo"
      :can-redo="canRedo"
      :submit-label="isNew ? t('common.create') : t('common.save')"
      @submit="save"
      @cancel="requestCancel"
      @remove="prompt = 'delete'"
      @undo="undo"
      @redo="redo"
      @flush-history="flushHistory"
    />

    <UiConfirmModal
      v-model:open="restoreOpen"
      :title="t('editor.restoreTitle')"
      :message="t('editor.restoreMessage')"
      :confirm-label="t('editor.restoreConfirm')"
      :cancel-label="t('editor.restoreDecline')"
      @confirm="acceptRestore"
    />

    <UiConfirmModal
      v-model:open="discardOpen"
      :title="t('editor.discardTitle')"
      :message="t('editor.discardMessage')"
      :confirm-label="t('editor.discardConfirm')"
      :cancel-label="t('editor.discardCancel')"
      @confirm="confirmDiscard"
    />

    <UiConfirmModal
      v-model:open="deleteOpen"
      danger
      :title="t('catalog.deleteTitle')"
      :message="t('catalog.deleteMessage', { title: todo?.title ?? '' })"
      :confirm-label="t('common.delete')"
      :pending="removing"
      @confirm="confirmDelete"
    />

    <UiConfirmModal
      v-model:open="staleOpen"
      :title="t('editor.staleTitle')"
      :message="t('editor.staleMessage')"
      :confirm-label="t('editor.staleConfirm')"
      :cancel-label="t('editor.staleCancel')"
      @confirm="confirmLoadRemote"
    />

    <UiAlertModal
      v-model:open="goneOpen"
      :title="t('editor.goneTitle')"
      :message="t('editor.goneMessage')"
    />

    <UiAlertModal v-model:open="errorOpen" :message="actionError ?? failure ?? ''" />
  </section>
</template>

<style lang="scss" scoped>
@use '~/assets/styles/abstracts' as a;

.todo-page {
  display: flex;
  flex-direction: column;
  flex: 1;
  gap: a.$space-md;
  min-height: 0;

  &__head {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    gap: a.$space-sm;
    min-width: 0;
  }

  &__title {
    min-width: 0;
    font-size: 1.5rem;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}
</style>
