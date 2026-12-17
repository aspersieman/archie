<template>
  <UContextMenu
    :items="items"
    :ui="{
      content: 'w-48'
    }"
  >
    <div
      @click="emit('edit', note)"
      class="relative flex cursor-pointer flex-col gap-3 overflow-hidden
        rounded-lg bg-white p-4 text-left ring-1 ring-muted transition-all duration-200
        focus:outline-none dark:bg-neutral-800 w-full"
      :class="{ 'opacity-60': note.archived }"
    >
      <div class="flex items-start justify-between gap-2">
        <p class="text-sm font-bold">
          {{ note.title }}
          <UBadge
            v-if="note.archived"
            label="Archived"
            color="neutral"
            variant="subtle"
            size="sm"
            class="ml-1 align-middle"
          />
        </p>
        <div class="flex items-center">
        <UTooltip :text="note.archived ? 'Unarchive' : 'Archive'">
        <UButton
          :icon="note.archived ? 'i-lucide-archive-restore' : 'i-lucide-archive'"
          color="neutral"
          variant="ghost"
          size="xs"
          :aria-label="note.archived ? 'Unarchive note' : 'Archive note'"
          @click.stop="toggleArchive"
        />
        </UTooltip>
        <UTooltip :text="note.pinned ? 'Unpin' : 'Pin'">
        <UButton
          :icon="note.pinned ? 'i-lucide-pin' : 'i-lucide-pin-off'"
          :color="note.pinned ? 'primary' : 'neutral'"
          variant="ghost"
          size="xs"
          :aria-label="note.pinned ? 'Unpin note' : 'Pin note'"
          @click.stop="togglePin"
        />
        </UTooltip>
        </div>
      </div>
      <div
        v-html="html"
        class="prose prose-neutral prose-sm text-muted flex-1"
      />
      <USeparator
        :ui="{
          border: 'border-black/5 dark:border-white/5'
        }"
      />
      <div class="flex justify-end">
        <span class="text-dimmed text-[10px]">
          {{ formattedDate }}
        </span>
      </div>
    </div>
  </UContextMenu>
</template>

<script lang="ts" setup>
import type { NotesRecord } from '@@/types/pocketbase'

const props = defineProps<{
  note: NotesRecord
}>()

const emit = defineEmits<{ edit: [note: NotesRecord] }>()
const { deleteNote, updateNote } = useNotes()

const html = computed(() => renderNoteMarkup(props.note.content))

const togglePin = () =>
  updateNote(props.note.id, { pinned: !props.note.pinned }, true)

const toggleArchive = () =>
  updateNote(props.note.id, { archived: !props.note.archived }, true)

const formattedDate = computed(() => {
  return useDateFormat(props.note.created, 'MMM D, YYYY').value
})

const handleDeleteNote = async (noteId: string) => {
  try {
    await deleteNote(noteId)
  } catch (error) {
    console.error('Error deleting note:', error)
  }
}

import type { ContextMenuItem } from '@nuxt/ui'

const items = computed<ContextMenuItem[]>(() => [
  {
    label: 'Edit',
    icon: 'i-lucide-pencil',
    onSelect: () => emit('edit', props.note)
  },
  {
    label: props.note.pinned ? 'Unpin' : 'Pin',
    icon: 'i-lucide-pin',
    onSelect: togglePin
  },
  {
    label: props.note.archived ? 'Unarchive' : 'Archive',
    icon: props.note.archived
      ? 'i-lucide-archive-restore'
      : 'i-lucide-archive',
    onSelect: toggleArchive
  },
  {
    label: 'Delete',
    icon: 'i-lucide-trash-2',
    color: 'error',
    onSelect: () => handleDeleteNote(props.note.id)
  }
])
</script>
