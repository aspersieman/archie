<template>
  <UForm :schema="schema" :state="state" class="space-y-4" @submit="onSubmit">
    <UFormField label="Title" name="title">
      <UInput v-model="state.title" class="w-full" size="lg" variant="subtle" />
    </UFormField>

    <UFormField
      label="Note"
      name="content"
      help="Supports **bold**, *italic*, `code`, ``` code blocks ```, and - bullets"
    >
      <UTextarea
        v-model="state.content"
        type="textarea"
        class="w-full"
        :rows="10"
        autoresize
        :maxrows="24"
        size="lg"
        variant="subtle"
      />
    </UFormField>
    <div class="flex items-center justify-between gap-2">
      <div class="text-muted flex items-center gap-1 text-sm" aria-live="polite">
        <template v-if="saving">
          <UIcon name="i-lucide-loader-circle" class="animate-spin" />
          <span>Saving...</span>
        </template>
        <template v-else-if="saveError">
          <UIcon name="i-lucide-alert-circle" class="text-error" />
          <span>Auto-save failed, will retry on next change</span>
        </template>
        <template v-else-if="lastSavedAt">
          <UIcon name="i-lucide-check" class="text-success" />
          <span>Saved at {{ lastSavedLabel }}</span>
        </template>
      </div>
      <UButton
        type="submit"
        size="lg"
        variant="subtle"
        :loading="saving"
        :disabled="saving"
      >
        Submit
      </UButton>
    </div>
  </UForm>
</template>

<script setup lang="ts">
import * as z from 'zod'
import type { NotesRecord } from '@@/types/pocketbase'

const AUTOSAVE_DELAY_MS = 2000

const { user } = useAuth()
const { activeWorkspace } = useWorkspaces()
const { pb } = usePocketbase()

const props = defineProps<{ note?: NotesRecord }>()

const emit = defineEmits(['close'])

const schema = z.object({
  title: z.string('Title is required'),
  content: z.string('Note content is required')
})

type Schema = z.output<typeof schema>

const state = reactive<Partial<Schema>>({
  title: props.note?.title,
  content: props.note?.content
})

const saving = ref(false)
const saveError = ref(false)
const lastSavedAt = ref<Date | null>(null)
// id of the note once it exists (existing note, or created by an auto-save)
const noteId = ref<string | undefined>(props.note?.id)
const savedSnapshot = ref(JSON.stringify([state.title ?? '', state.content ?? '']))
const snapshot = () => JSON.stringify([state.title ?? '', state.content ?? ''])
const isDirty = () => snapshot() !== savedSnapshot.value

const lastSavedLabel = computed(() =>
  lastSavedAt.value?.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
)

const toast = useToast()

// Returns true when the current content is persisted.
async function save(): Promise<boolean> {
  if (saving.value) return false
  if (!isDirty()) return true
  const current = snapshot()
  const data = { title: state.title ?? '', content: state.content ?? '' }
  saving.value = true
  try {
    if (noteId.value) {
      await pb.collection('notes').update(noteId.value, data)
    } else {
      const created = await pb.collection('notes').create({
        user: user.value?.id as string,
        workspace: activeWorkspace.value?.id as string,
        ...data
      })
      noteId.value = created.id
    }
    savedSnapshot.value = current
    lastSavedAt.value = new Date()
    saveError.value = false
    return true
  } catch (error) {
    console.error('Error saving note:', error)
    saveError.value = true
    return false
  } finally {
    saving.value = false
  }
}

async function autoSave() {
  const hasContent = !!(state.title?.trim() || state.content?.trim())
  if (!isDirty() || !hasContent) return
  if (saving.value) {
    // retry once the in-flight save settles
    const stop = watch(saving, () => {
      stop()
      autoSave()
    })
    return
  }
  await save()
  // edits made while saving still need persisting
  if (!saveError.value && isDirty()) scheduleAutoSave()
}

const { start: scheduleAutoSave, stop: cancelAutoSave } = useTimeoutFn(
  autoSave,
  AUTOSAVE_DELAY_MS,
  { immediate: false }
)

// restart the timer on each change so we save after the user pauses typing
watch(
  () => [state.title, state.content],
  () => {
    if (isDirty()) scheduleAutoSave()
  }
)

onBeforeUnmount(() => {
  cancelAutoSave()
  // flush unsaved edits when the modal closes
  if (isDirty() && (state.title?.trim() || state.content?.trim())) save()
})

async function onSubmit() {
  cancelAutoSave()
  if (await save()) {
    toast.add({
      title: props.note ? 'Note updated' : 'Note saved',
      description: 'Your note has been saved successfully',
      icon: 'i-lucide-check',
      color: 'success'
    })
    emit('close')
  } else if (!saving.value) {
    toast.add({
      title: 'Error saving note',
      description: 'Please try again later',
      icon: 'i-lucide-alert-circle',
      color: 'error'
    })
  }
}
</script>
