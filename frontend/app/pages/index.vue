<template>
  <div class="min-h-dvh bg-[#10213f]">
    <header
      class="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#1d355a] bg-[#10213f] px-4 shadow-sm sm:px-6"
    >
      <div class="flex items-center gap-2">
        <img src="/banner.png" alt="Archie" class="h-10 w-auto object-contain sm:h-11" />
      </div>
      <div class="flex items-center gap-1">
        <UButton
          variant="ghost"
          class="text-white/90 hover:bg-white/10 hover:text-white"
          icon="i-lucide-import"
          aria-label="Import SSH config"
          @click="sshConfigInputRef?.click()"
        >
          <span class="hidden sm:inline">Import SSH</span>
        </UButton>
        <input
          ref="sshConfigInputRef"
          type="file"
          class="hidden"
          aria-label="SSH config file"
          @change="onSshConfigFile"
        />
        <UButton
          variant="ghost"
          class="text-white/90 hover:bg-white/10 hover:text-white"
          icon="i-lucide-folder-plus"
          aria-label="New group"
          @click="openGroupModal()"
        >
          <span class="hidden sm:inline">New group</span>
        </UButton>
        <UButton
          variant="ghost"
          class="text-white/90 hover:bg-white/10 hover:text-white"
          icon="i-lucide-plus"
          label="Add link"
          @click="openCreate"
        />
        <UDropdownMenu :items="userMenuItems">
          <UButton
            variant="ghost"
            class="text-white/90 hover:bg-white/10 hover:text-white"
            icon="i-lucide-ellipsis-vertical"
            aria-label="Menu"
          />
        </UDropdownMenu>
      </div>
    </header>

    <main class="mx-auto max-w-6xl px-4 py-8 sm:py-12">
      <div class="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold tracking-tight text-white sm:text-3xl">Your links</h1>
          <p class="mt-1 text-sm text-white/60">
            {{ links.length }} {{ links.length === 1 ? 'link' : 'links' }} on your home screen
          </p>
          <div v-if="monitoredLinks.length" class="mt-2 flex flex-wrap items-center gap-2 text-xs">
            <span class="text-white/55">Monitored:</span>
            <span class="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2 py-1 text-emerald-200 ring-1 ring-emerald-400/20">
              <span class="size-1.5 rounded-full bg-emerald-400" />
              {{ monitorUpCount }} up
            </span>
            <span class="inline-flex items-center gap-1.5 rounded-full bg-red-500/15 px-2 py-1 text-red-200 ring-1 ring-red-400/20">
              <span class="size-1.5 rounded-full bg-red-400" />
              {{ monitorDownCount }} down
            </span>
            <span
              v-if="monitorUnknownCount"
              class="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2 py-1 text-white/70 ring-1 ring-white/10"
            >
              <span class="size-1.5 rounded-full bg-white/50" />
              {{ monitorUnknownCount }} pending
            </span>
          </div>
        </div>
        <div class="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
          <USelect
            v-if="monitoredLinks.length"
            v-model="monitorFilter"
            :items="monitorFilterItems"
            class="w-full sm:w-44"
            aria-label="Filter by monitor status"
          />
          <button
            ref="searchTriggerRef"
            type="button"
            class="flex w-full items-center gap-2 rounded-lg border border-white/15 bg-white/[0.06] px-3 py-2 text-left text-sm text-white/50 shadow-sm transition-colors hover:border-white/25 hover:bg-white/10 hover:text-white/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-400 sm:w-72"
            aria-haspopup="dialog"
            :aria-expanded="searchOpen"
            aria-label="Search links"
            @click="searchOpen = true"
          >
            <UIcon name="i-lucide-search" class="size-4 shrink-0" />
            <span class="flex-1">Search links…</span>
            <span class="hidden items-center gap-1 sm:flex" aria-hidden="true">
              <kbd class="rounded border border-white/15 bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-white/60">Ctrl</kbd>
              <kbd class="rounded border border-white/15 bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-white/60">Space</kbd>
            </span>
          </button>
        </div>
      </div>

      <div
        v-if="loading && !links.length"
        class="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8"
      >
        <USkeleton v-for="n in 12" :key="n" class="aspect-square w-full rounded-2xl" />
      </div>

      <UEmpty
        v-else-if="!search && !links.length"
        icon="i-lucide-link-2"
        title="No links yet"
        description="Add your first link to get started."
      >
        <UButton label="Add a link" icon="i-lucide-plus" @click="openCreate" />
      </UEmpty>

      <UEmpty
        v-else-if="(search || monitorFilter !== 'all') && !filteredLinksFlat.length"
        icon="i-lucide-link-2"
        title="No matching links"
        :description="search ? 'Try a different search or filter.' : 'Try a different monitor filter.'"
      />

      <!-- Search/filter mode: ignore groups and show flat results -->
      <div
        v-else-if="search || monitorFilter !== 'all'"
        class="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8"
      >
        <LinkCard
          v-for="link in filteredLinksFlat"
          :key="link.id"
          :link="link"
          :preview-url="previewUrl(link)"
          :favicon-url="faviconUrl(link)"
          :glyph="glyph(link)"
          :broken-preview="!!brokenPreviews[link.id]"
          :monitor-title="monitorTitle(link)"
          :monitor-pulsing="monitorPulsing(link)"
          :monitor-dot-class="monitorDotClass(link)"
          :monitor-ping-class="monitorPingClass(link)"
          :monitor-glow-class="monitorGlowClass(link)"
          :menu-items="linkMenuItems(link)"
          :draggable="false"
          @open="openLink(link, $event)"
          @preview-error="onPreviewError(link.id)"
          @favicon-error="onFaviconError(link.id)"
        />
      </div>

      <!-- ALL mode: sections per group (supports drag & drop) -->
      <div v-else-if="groupDisplayMode === 'all'" class="space-y-8">
        <section
          v-for="section in groupedSections"
          :key="section.key"
          class="rounded-2xl transition-colors"
          :class="dragOverGroup === section.key ? 'bg-white/5 ring-1 ring-white/15' : ''"
          @dragover.prevent="onDragOver(section.key)"
          @dragleave="onDragLeave(section.key)"
          @drop.prevent="onDrop(section.groupValue)"
        >
          <div v-if="!(section.key === '__none__' && groupedSections.length === 1)" class="mb-3 flex items-center justify-between gap-3">
            <div class="flex items-center gap-2">
              <h2 class="text-sm font-semibold tracking-wide text-white/85 uppercase">
                {{ section.label }}
              </h2>
              <span class="rounded-full bg-white/10 px-2 py-0.5 text-[11px] text-white/60">
                {{ section.links.length }}
              </span>
            </div>
            <UButton
              v-if="section.groupValue"
              variant="ghost"
              size="xs"
              class="text-white/60 hover:text-white"
              icon="i-lucide-pencil"
              aria-label="Edit group"
              @click="openGroupModal(section.groupValue)"
            />
          </div>

          <div
            v-if="section.links.length"
            class="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8"
          >
            <LinkCard
              v-for="link in section.links"
              :key="link.id"
              :link="link"
              :preview-url="previewUrl(link)"
              :favicon-url="faviconUrl(link)"
              :glyph="glyph(link)"
              :broken-preview="!!brokenPreviews[link.id]"
              :monitor-title="monitorTitle(link)"
              :monitor-pulsing="monitorPulsing(link)"
              :monitor-dot-class="monitorDotClass(link)"
              :monitor-ping-class="monitorPingClass(link)"
              :monitor-glow-class="monitorGlowClass(link)"
              :menu-items="linkMenuItems(link)"
              :draggable="true"
              @open="openLink(link, $event)"
              @preview-error="onPreviewError(link.id)"
              @favicon-error="onFaviconError(link.id)"
              @dragstart="onDragStart(link.id)"
              @dragend="onDragEnd"
            />
          </div>
          <div
            v-else-if="groupedSections.length > 1 || section.groupValue"
            class="rounded-xl border border-dashed border-white/15 px-4 py-6 text-center text-sm text-white/45"
          >
            Drag links here or use “New group” to add links.
          </div>
        </section>
      </div>

      <!-- TABS mode -->
      <div v-else-if="groupDisplayMode === 'tabs'" class="space-y-5">
        <div class="flex flex-wrap gap-2 border-b border-white/10 pb-3">
          <button
            v-for="section in groupedSections"
            :key="section.key"
            class="rounded-full px-3 py-1.5 text-sm font-medium transition-colors"
            :class="activeTab === section.key ? 'bg-white text-[#10213f]' : 'bg-white/10 text-white/75 hover:bg-white/15 hover:text-white'"
            @click="activeTab = section.key"
          >
            {{ section.label }}
            <span class="ml-1 text-xs opacity-70">{{ section.links.length }}</span>
          </button>
        </div>

        <div v-if="activeSection">
          <div class="mb-3 flex items-center justify-between gap-3">
            <p class="text-sm text-white/60">{{ activeSection.links.length }} {{ activeSection.links.length === 1 ? 'link' : 'links' }}</p>
            <UButton
              v-if="activeSection.groupValue"
              variant="ghost"
              size="xs"
              class="text-white/60 hover:text-white"
              icon="i-lucide-pencil"
              label="Edit group"
              @click="openGroupModal(activeSection.groupValue)"
            />
          </div>
          <div
            v-if="activeSection.links.length"
            class="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8"
          >
            <LinkCard
              v-for="link in activeSection.links"
              :key="link.id"
              :link="link"
              :preview-url="previewUrl(link)"
              :favicon-url="faviconUrl(link)"
              :glyph="glyph(link)"
              :broken-preview="!!brokenPreviews[link.id]"
              :monitor-title="monitorTitle(link)"
              :monitor-pulsing="monitorPulsing(link)"
              :monitor-dot-class="monitorDotClass(link)"
              :monitor-ping-class="monitorPingClass(link)"
              :monitor-glow-class="monitorGlowClass(link)"
              :menu-items="linkMenuItems(link)"
              :draggable="false"
              @open="openLink(link, $event)"
              @preview-error="onPreviewError(link.id)"
              @favicon-error="onFaviconError(link.id)"
            />
          </div>
          <div
            v-else
            class="rounded-xl border border-dashed border-white/15 px-4 py-10 text-center text-sm text-white/45"
          >
            No links in this group yet.
          </div>
        </div>
      </div>

      <!-- PAGES mode: phone-home-screen style -->
      <div v-else class="space-y-5">
        <div class="mx-auto max-w-5xl">
          <div class="min-h-[320px] rounded-3xl border border-white/10 bg-white/[0.03] p-4 sm:p-6">
            <div
              v-if="activeSection && activeSection.links.length"
              class="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8"
            >
              <LinkCard
                v-for="link in activeSection.links"
                :key="link.id"
                :link="link"
                :preview-url="previewUrl(link)"
                :favicon-url="faviconUrl(link)"
                :glyph="glyph(link)"
                :broken-preview="!!brokenPreviews[link.id]"
                :monitor-title="monitorTitle(link)"
                :monitor-pulsing="monitorPulsing(link)"
                :monitor-dot-class="monitorDotClass(link)"
                :monitor-ping-class="monitorPingClass(link)"
                :monitor-glow-class="monitorGlowClass(link)"
                :menu-items="linkMenuItems(link)"
                :draggable="false"
                @open="openLink(link, $event)"
                @preview-error="onPreviewError(link.id)"
                @favicon-error="onFaviconError(link.id)"
              />
            </div>
            <div
              v-else
              class="flex min-h-[260px] items-center justify-center rounded-xl border border-dashed border-white/15 px-4 py-10 text-center text-sm text-white/45"
            >
              No links in this group yet.
            </div>
          </div>

          <div class="mt-5 flex flex-col items-center gap-3">
            <div class="flex items-center gap-2">
              <button
                v-for="(section, idx) in groupedSections"
                :key="section.key"
                class="h-2.5 rounded-full transition-all"
                :class="activePageIndex === idx ? 'w-6 bg-white' : 'w-2.5 bg-white/30 hover:bg-white/50'"
                :aria-label="`Go to ${section.label}`"
                @click="activePageIndex = idx"
              />
            </div>
            <div class="flex items-center gap-3">
              <UButton
                variant="ghost"
                color="neutral"
                class="text-white/70 hover:text-white"
                icon="i-lucide-chevron-left"
                aria-label="Previous group"
                :disabled="activePageIndex <= 0"
                @click="activePageIndex = Math.max(0, activePageIndex - 1)"
              />
              <div class="min-w-[140px] text-center">
                <p class="text-base font-semibold text-white">{{ activeSection?.label || 'No group' }}</p>
                <p class="text-xs text-white/50">{{ activeSection?.links.length || 0 }} links</p>
              </div>
              <UButton
                variant="ghost"
                color="neutral"
                class="text-white/70 hover:text-white"
                icon="i-lucide-chevron-right"
                aria-label="Next group"
                :disabled="activePageIndex >= groupedSections.length - 1"
                @click="activePageIndex = Math.min(groupedSections.length - 1, activePageIndex + 1)"
              />
            </div>
            <UButton
              v-if="activeSection?.groupValue"
              variant="ghost"
              size="xs"
              class="text-white/60 hover:text-white"
              icon="i-lucide-pencil"
              label="Edit group"
              @click="openGroupModal(activeSection.groupValue)"
            />
          </div>
        </div>
      </div>
    </main>

    <UModal v-model:open="formOpen" :title="editing ? 'Edit link' : 'Add a link'">
      <template #body>
        <UForm :schema="linkSchema" :state="form" class="space-y-4" @submit="save">
          <UFormField label="Title" name="title">
            <UInput v-model="form.title" placeholder="My website" class="w-full" />
          </UFormField>
          <UFormField label="Link type" name="type">
            <USelect
              v-model="form.type"
              :items="linkTypeItems"
              class="w-full"
            />
          </UFormField>
          <UFormField
            :label="form.type === 'ssh' ? 'SSH address' : 'URL'"
            name="url"
            :hint="form.type === 'ssh' ? 'Opens in your terminal app via the ssh:// protocol. No preview or monitoring for SSH links.' : undefined"
          >
            <UInput
              v-model="form.url"
              :placeholder="form.type === 'ssh' ? 'ssh://user@server.example.com' : 'https://example.com'"
              class="w-full"
            />
          </UFormField>
          <UFormField label="Group" name="group">
            <div class="space-y-2">
              <USelect
                v-model="form.group"
                :items="groupSelectItems"
                class="w-full"
              />
              <UInput
                v-if="form.group === '__new__'"
                v-model="form.newGroupName"
                placeholder="New group name"
                class="w-full"
              />
            </div>
          </UFormField>
          <div
            class="flex items-center justify-between rounded-lg border border-default p-3"
            :class="form.type === 'ssh' ? 'opacity-60' : ''"
          >
            <div>
              <p class="text-sm font-medium">Monitor this link</p>
              <p class="text-muted text-xs">
                {{ form.type === 'ssh' ? 'SSH links cannot be monitored.' : 'Check every 2 minutes and show its status.' }}
              </p>
            </div>
            <USwitch v-model="form.monitor_enabled" :disabled="form.type === 'ssh'" />
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <UButton type="button" variant="ghost" color="neutral" label="Cancel" @click="formOpen = false" />
            <UButton type="submit" :label="editing ? 'Save' : 'Add link'" :loading="saving" />
          </div>
        </UForm>
      </template>
    </UModal>

    <UModal v-model:open="importOpen" title="Import SSH config">
      <template #body>
        <div class="space-y-4">
          <p class="text-sm text-muted">
            Review the hosts parsed from <span class="font-medium text-default">{{ importFileName || 'your config file' }}</span>.
            The file is read locally in your browser — only the links below are sent to Archie.
            Tip: in the file picker, press <kbd class="rounded border border-default bg-elevated px-1 text-[11px]">Ctrl+H</kbd> to show hidden files such as <code>~/.ssh/config</code>.
          </p>

          <div v-if="importErrors.length" class="rounded-lg border border-error/40 bg-error/10 p-3">
            <p class="text-sm font-medium text-error">Errors — nothing will be imported until these are fixed in the config file:</p>
            <ul class="mt-1 max-h-40 list-disc space-y-1 overflow-auto pl-5 text-xs text-error">
              <li v-for="(problem, idx) in importErrors" :key="`err-${idx}`">{{ problem.message }}</li>
            </ul>
          </div>

          <div v-if="importFailures.length" class="rounded-lg border border-error/40 bg-error/10 p-3">
            <p class="text-sm font-medium text-error">These links could not be created:</p>
            <ul class="mt-1 max-h-40 list-disc space-y-1 overflow-auto pl-5 text-xs text-error">
              <li v-for="(failure, idx) in importFailures" :key="`fail-${idx}`">
                {{ failure.title }}: <span class="break-all">{{ failure.message }}</span>
              </li>
            </ul>
          </div>

          <div v-if="importEntries.length" class="max-h-64 space-y-1 overflow-auto rounded-lg border border-default p-3">
            <div
              v-for="entry in importEntries"
              :key="`${entry.alias}-${entry.url}`"
              class="flex items-center gap-2 px-1 py-0.5"
            >
              <UIcon name="i-lucide-terminal" class="size-4 shrink-0 text-muted" />
              <span class="truncate text-sm font-medium">{{ entry.title }}</span>
              <span class="truncate text-xs text-muted">{{ entry.url }}</span>
            </div>
          </div>
          <p v-else-if="!importErrors.length" class="text-sm text-muted">No importable hosts were found in this file.</p>

          <div v-if="importSkipped.length" class="rounded-lg border border-default bg-elevated/50 p-3">
            <p class="text-sm font-medium">Skipped</p>
            <ul class="mt-1 max-h-40 list-disc space-y-1 overflow-auto pl-5 text-xs text-muted">
              <li v-for="(problem, idx) in importSkipped" :key="`skip-${idx}`">{{ problem.message }}</li>
            </ul>
          </div>

          <div class="flex justify-end gap-2 pt-2">
            <UButton type="button" variant="ghost" color="neutral" label="Cancel" :disabled="importingSsh" @click="importOpen = false" />
            <UButton
              type="button"
              :label="`Import ${importEntries.length} ${importEntries.length === 1 ? 'link' : 'links'}`"
              icon="i-lucide-import"
              :loading="importingSsh"
              :disabled="!!importErrors.length || !importEntries.length"
              @click="importSshLinks"
            />
          </div>
        </div>
      </template>
    </UModal>

    <LinkSearch v-model:open="searchOpen" :links="links" @open-link="openLink" />

    <UModal v-model:open="groupModalOpen" :title="groupModalMode === 'create' ? 'New group' : 'Edit group'">
      <template #body>
        <div class="space-y-4">
          <UFormField label="Group name" name="groupName">
            <UInput v-model="groupForm.name" placeholder="e.g. Work" class="w-full" />
          </UFormField>
          <UFormField label="Links in this group" name="groupLinks">
            <div class="max-h-64 space-y-2 overflow-auto rounded-lg border border-default p-3">
              <label
                v-for="link in links"
                :key="link.id"
                class="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 hover:bg-elevated/50"
              >
                <UCheckbox
                  :model-value="groupForm.selectedIds.includes(link.id)"
                  @update:model-value="(v: boolean | 'indeterminate') => toggleGroupLink(link.id, v === true)"
                />
                <span class="min-w-0 flex-1 truncate text-sm">{{ link.title }}</span>
                <span v-if="link.group && link.group !== groupForm.originalName" class="truncate text-xs text-muted">
                  {{ link.group }}
                </span>
              </label>
              <p v-if="!links.length" class="text-sm text-muted">No links yet.</p>
            </div>
            <template #hint>
              <span class="text-xs text-muted">Checked links will be moved into this group.</span>
            </template>
          </UFormField>
          <div class="flex items-center justify-between gap-2 pt-2">
            <UButton
              v-if="groupModalMode === 'edit'"
              type="button"
              variant="ghost"
              color="error"
              label="Delete group"
              @click="deleteGroup(groupForm.originalName)"
            />
            <span v-else />
            <div class="flex gap-2">
              <UButton type="button" variant="ghost" color="neutral" label="Cancel" @click="groupModalOpen = false" />
              <UButton type="button" :label="groupModalMode === 'create' ? 'Create group' : 'Save group'" :loading="groupSaving" @click="saveGroup" />
            </div>
          </div>
        </div>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import * as z from 'zod'
import type { FormSubmitEvent, DropdownMenuItem } from '@nuxt/ui'
import type { LinksRecord } from '@@/types/pocketbase'
import { isSshLink, isValidSshAddress, normalizeLinkUrl } from '~/utils/links'
import { parseSshConfig } from '~/utils/sshConfig'
import type { SshConfigEntry, SshConfigProblem } from '~/utils/sshConfig'

definePageMeta({ middleware: 'auth' })

type GroupDisplayMode = 'all' | 'pages' | 'tabs'

const { pb, user } = usePocketbase()
const { signOut } = useAuth()
const { links, loading, groups, fetchLinks, createLink, createLinks, updateLink, deleteLink, setLinkGroup } = useLinks()

const search = ref('')
const searchOpen = ref(false)
const searchTriggerRef = ref<HTMLButtonElement | null>(null)
const sshConfigInputRef = ref<HTMLInputElement | null>(null)
const importOpen = ref(false)
const importingSsh = ref(false)
const importFileName = ref('')
const importEntries = ref<SshConfigEntry[]>([])
const importProblems = ref<SshConfigProblem[]>([])
const importFailures = ref<Array<{ title: string; message: string }>>([])
const MAX_SSH_CONFIG_BYTES = 512 * 1024
const importErrors = computed(() => importProblems.value.filter((p) => p.kind === 'error'))
const importSkipped = computed(() => importProblems.value.filter((p) => p.kind === 'skipped'))
const formOpen = ref(false)
const editing = ref<string | null>(null)
const saving = ref(false)
const brokenFavicons = reactive<Record<string, boolean>>({})
const brokenPreviews = reactive<Record<string, boolean>>({})

type MonitorFilter = 'all' | 'up' | 'down' | 'pending' | 'unmonitored'
const monitorFilter = ref<MonitorFilter>('all')

const GROUP_MODE_KEY = 'archie:group-display-mode:v1'
const groupDisplayMode = ref<GroupDisplayMode>('all')

// Reka SelectItem values cannot be empty strings, so "no group" uses a sentinel in the form.
const NO_GROUP_VALUE = '__no_group__'

const form = reactive({
  title: '',
  url: '',
  type: 'web',
  monitor_enabled: false,
  group: NO_GROUP_VALUE,
  newGroupName: ''
})

const linkTypeItems = [
  { label: 'Website', value: 'web' },
  { label: 'SSH', value: 'ssh' }
]

// Switching to SSH turns monitoring off; SSH links cannot be monitored.
watch(
  () => form.type,
  (type) => {
    if (type === 'ssh') form.monitor_enabled = false
  }
)

const linkSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  url: z
    .string()
    .min(1, 'URL is required')
    .superRefine((val, ctx) => {
      if (form.type === 'ssh') {
        if (!isValidSshAddress(val)) {
          ctx.addIssue({
            code: 'custom',
            message: 'Enter a valid SSH address, e.g. ssh://user@server.example.com'
          })
        }
      } else if (!z.url('Enter a valid URL').safeParse(val).success) {
        ctx.addIssue({ code: 'custom', message: 'Enter a valid URL' })
      }
    })
})

onMounted(() => {
  try {
    const saved = localStorage.getItem(GROUP_MODE_KEY)
    if (saved === 'all' || saved === 'pages' || saved === 'tabs') {
      groupDisplayMode.value = saved
    }
  } catch {
    // ignore
  }
})

watch(groupDisplayMode, (val) => {
  try {
    localStorage.setItem(GROUP_MODE_KEY, val)
  } catch {
    // ignore
  }
})

const normalizedGroups = computed(() => groups.value.filter(Boolean))

const groupSelectItems = computed(() => {
  const items: Array<{ label: string; value: string }> = [
    { label: 'No group', value: NO_GROUP_VALUE },
    ...normalizedGroups.value.map((g) => ({ label: g, value: g })),
    { label: '+ Create new group…', value: '__new__' }
  ]
  // When editing, keep current custom group visible if it somehow isn't in list
  if (form.group && form.group !== '__new__' && form.group !== NO_GROUP_VALUE && !items.some(i => i.value === form.group)) {
    items.splice(items.length - 1, 0, { label: form.group, value: form.group })
  }
  return items
})

const monitoredLinks = computed(() =>
  links.value.filter((l) => l.monitor_enabled && !isSshLink(l))
)
const monitorUpCount = computed(() => monitoredLinks.value.filter((l) => !!l.last_checked && !!l.is_up).length)
const monitorDownCount = computed(() => monitoredLinks.value.filter((l) => !!l.last_checked && !l.is_up).length)
const monitorUnknownCount = computed(() => monitoredLinks.value.filter((l) => !l.last_checked).length)

const monitorFilterItems = computed(() => [
  { label: 'All statuses', value: 'all' },
  { label: `Up (${monitorUpCount.value})`, value: 'up' },
  { label: `Down (${monitorDownCount.value})`, value: 'down' },
  { label: `Pending (${monitorUnknownCount.value})`, value: 'pending' },
  { label: 'Not monitored', value: 'unmonitored' }
])

watch(monitoredLinks, (list) => {
  if (!list.length && monitorFilter.value !== 'all') {
    monitorFilter.value = 'all'
  }
})

function matchesMonitorFilter(link: LinksRecord) {
  const monitored = !!link.monitor_enabled && !isSshLink(link)
  switch (monitorFilter.value) {
    case 'up':
      return monitored && !!link.last_checked && !!link.is_up
    case 'down':
      return monitored && !!link.last_checked && !link.is_up
    case 'pending':
      return monitored && !link.last_checked
    case 'unmonitored':
      return !monitored
    default:
      return true
  }
}

const filteredLinksFlat = computed(() => {
  const term = search.value.trim().toLowerCase()
  return links.value.filter((link) => {
    if (!matchesMonitorFilter(link)) return false
    if (!term) return true
    return link.title.toLowerCase().includes(term) || (link.url || '').toLowerCase().includes(term)
  })
})

interface GroupSection {
  key: string
  label: string
  groupValue: string // '' means no group
  links: LinksRecord[]
}

const groupedSections = computed<GroupSection[]>(() => {
  const byGroup = new Map<string, LinksRecord[]>()
  for (const name of normalizedGroups.value) byGroup.set(name, [])
  const noGroup: LinksRecord[] = []

  for (const link of links.value) {
    if (!matchesMonitorFilter(link)) continue
    const g = (link.group || '').trim()
    if (!g) {
      noGroup.push(link)
    } else {
      if (!byGroup.has(g)) byGroup.set(g, [])
      byGroup.get(g)!.push(link)
    }
  }

  const sections: GroupSection[] = []
  // Named groups first (sorted)
  for (const name of Array.from(byGroup.keys()).sort((a, b) => a.localeCompare(b))) {
    sections.push({ key: `g:${name}`, label: name, groupValue: name, links: byGroup.get(name) || [] })
  }
  // Always show "No group" section (useful as drop target / visibility) when not filtering everything out
  sections.push({ key: '__none__', label: 'No group', groupValue: '', links: noGroup })
  return sections
})

// Tabs/pages active selection
const activeTab = ref<string>('__none__')
const activePageIndex = ref(0)

watch(groupedSections, (sections) => {
  if (!sections.length) return
  if (!sections.some(s => s.key === activeTab.value)) {
    // prefer first non-empty, else first
    const firstNonEmpty = sections.find(s => s.links.length > 0) || sections[0]
    if (firstNonEmpty) activeTab.value = firstNonEmpty.key
  }
  if (activePageIndex.value >= sections.length) activePageIndex.value = Math.max(0, sections.length - 1)
  if (activePageIndex.value < 0) activePageIndex.value = 0
}, { immediate: true })

const activeSection = computed(() => {
  if (groupDisplayMode.value === 'pages') {
    return groupedSections.value[activePageIndex.value] || groupedSections.value[0] || null
  }
  return groupedSections.value.find(s => s.key === activeTab.value) || groupedSections.value[0] || null
})

// When switching to pages mode, sync page index with active tab
watch(groupDisplayMode, (mode) => {
  if (mode === 'pages') {
    const idx = groupedSections.value.findIndex(s => s.key === activeTab.value)
    activePageIndex.value = idx >= 0 ? idx : 0
  } else if (mode === 'tabs') {
    const s = groupedSections.value[activePageIndex.value]
    if (s) activeTab.value = s.key
  }
})

const userMenuItems = computed<DropdownMenuItem[][]>(() => [
  [
    {
      label: 'Group display',
      icon: 'i-lucide-layout-grid',
      children: [
        [
          {
            label: 'All (sections)',
            icon: groupDisplayMode.value === 'all' ? 'i-lucide-check' : undefined,
            onSelect: () => { groupDisplayMode.value = 'all' }
          },
          {
            label: 'Pages',
            icon: groupDisplayMode.value === 'pages' ? 'i-lucide-check' : undefined,
            onSelect: () => { groupDisplayMode.value = 'pages' }
          },
          {
            label: 'Tabs',
            icon: groupDisplayMode.value === 'tabs' ? 'i-lucide-check' : undefined,
            onSelect: () => { groupDisplayMode.value = 'tabs' }
          }
        ]
      ]
    }
  ],
  [
    {
      label: user.value?.email || 'Account',
      icon: 'i-lucide-user',
      disabled: true
    },
    { label: 'Log out', icon: 'i-lucide-log-out', color: 'error' as const, onSelect: signOut }
  ]
])

function linkMenuItems(link: LinksRecord): DropdownMenuItem[][] {
  const groupItems: DropdownMenuItem[] = [
    { label: 'No group', icon: !(link.group || '').trim() ? 'i-lucide-check' : undefined, onSelect: () => setLinkGroup(link.id, '') },
    ...normalizedGroups.value.map((g) => ({
      label: g,
      icon: (link.group || '').trim() === g ? 'i-lucide-check' : undefined,
      onSelect: () => setLinkGroup(link.id, g)
    })),
    { label: 'New group…', icon: 'i-lucide-plus', onSelect: () => openGroupModal(undefined, link.id) }
  ]

  const ssh = isSshLink(link)

  const items: DropdownMenuItem[][] = [
    [
      {
        label: ssh ? 'Open in terminal' : 'Open link',
        icon: ssh ? 'i-lucide-terminal' : 'i-lucide-external-link',
        onSelect: () => openLink(link)
      },
      { label: 'Edit', icon: 'i-lucide-pencil', onSelect: () => openEdit(link) },
      { label: 'Move to group', icon: 'i-lucide-folder-input', children: [groupItems] },
      ...(ssh
        ? []
        : [
            {
              label: link.monitor_enabled ? 'Stop monitoring' : 'Monitor',
              icon: 'i-lucide-activity',
              onSelect: () =>
                updateLink(link.id, { monitor_enabled: !link.monitor_enabled })
            } as DropdownMenuItem
          ])
    ]
  ]

  if ((link.group || '').trim()) {
    items[0]!.splice(3, 0, { label: 'Remove from group', icon: 'i-lucide-folder-minus', onSelect: () => setLinkGroup(link.id, '') })
  }

  items.push([
    { label: 'Delete', icon: 'i-lucide-trash-2', color: 'error' as const, onSelect: () => remove(link) }
  ])

  return items
}

function normalizeUrl(url: string) {
  return normalizeLinkUrl(url)
}

function hostname(url: string) {
  try {
    return new URL(normalizeUrl(url)).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

function glyph(link: LinksRecord) {
  const name = (link.title || hostname(link.url) || '?').trim()
  return name.charAt(0).toUpperCase()
}

function faviconUrl(link: LinksRecord) {
  if (isSshLink(link)) return null
  if (link.icon || brokenFavicons[link.id]) return null
  try {
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(hostname(link.url))}&sz=128`
  } catch {
    return null
  }
}

function previewUrl(link: LinksRecord) {
  // No screenshot can be taken of an SSH target; the card shows a terminal icon instead.
  if (isSshLink(link)) return null
  if (brokenPreviews[link.id]) return null
  const url = normalizeUrl(link.url)
  return `https://image.thum.io/get/width/480/noanimate/${url}`
}

function onPreviewError(id: string) {
  brokenPreviews[id] = true
}

function monitorTitle(link: LinksRecord) {
  if (!link.monitor_enabled || isSshLink(link)) return ''
  if (!link.last_checked) return 'Monitoring enabled — not checked yet'
  return link.is_up ? 'Up' : 'Down'
}

function monitorPulsing(link: LinksRecord) {
  return link.monitor_enabled && !isSshLink(link) && !!link.last_checked
}

function monitorDotClass(link: LinksRecord) {
  if (!link.last_checked) return 'bg-neutral-400 dark:bg-neutral-500'
  if (link.is_up) return 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.55)]'
  return 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.55)]'
}

function monitorPingClass(link: LinksRecord) {
  return link.is_up ? 'bg-emerald-400' : 'bg-red-400'
}

function monitorGlowClass(link: LinksRecord) {
  return link.is_up ? 'bg-emerald-500/70' : 'bg-red-500/70'
}

function onFaviconError(id: string) {
  brokenFavicons[id] = true
}

function openLink(link: LinksRecord, event?: MouseEvent) {
  if (isSshLink(link)) {
    // Hand the ssh:// URL to the OS protocol handler (terminal app), which
    // prompts the user. Use a throwaway anchor so card clicks (where we
    // prevent the card anchor's own navigation) and menu/search opens all
    // go through exactly one prompt.
    event?.preventDefault()
    const anchor = document.createElement('a')
    anchor.href = normalizeLinkUrl(link.url, 'ssh')
    anchor.rel = 'noopener noreferrer'
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    return
  }
  window.open(normalizeUrl(link.url), '_blank', 'noopener,noreferrer')
}

function openCreate() {
  editing.value = null
  form.title = ''
  form.url = ''
  form.type = 'web'
  form.monitor_enabled = false
  form.group = NO_GROUP_VALUE
  form.newGroupName = ''
  formOpen.value = true
}

function openEdit(link: LinksRecord) {
  const ssh = isSshLink(link)
  editing.value = link.id
  form.title = link.title
  form.url = link.url
  form.type = ssh ? 'ssh' : 'web'
  form.monitor_enabled = ssh ? false : link.monitor_enabled
  form.group = (link.group || '').trim() || NO_GROUP_VALUE
  form.newGroupName = ''
  formOpen.value = true
}

async function save(event: FormSubmitEvent<z.output<typeof linkSchema>>) {
  saving.value = true
  const groupName =
    form.group === '__new__'
      ? form.newGroupName.trim()
      : form.group === NO_GROUP_VALUE
        ? ''
        : (form.group || '').trim()
  const url = normalizeLinkUrl(event.data.url.trim(), form.type)
  // An ssh:// address is an SSH link even if pasted into the website form.
  const type = isSshLink({ type: form.type, url }) ? 'ssh' : 'web'
  const payload = {
    title: event.data.title.trim(),
    url,
    type,
    monitor_enabled: type === 'ssh' ? false : form.monitor_enabled,
    group: groupName
  }
  if (editing.value) {
    await updateLink(editing.value, payload)
  } else {
    await createLink(payload)
  }
  saving.value = false
  formOpen.value = false
}

function canonicalSshKey(url: string): string | null {
  try {
    const parsed = new URL(normalizeLinkUrl(url, 'ssh'))
    return `${parsed.username}@${parsed.hostname.toLowerCase()}:${parsed.port || ''}`
  } catch {
    return null
  }
}

async function onSshConfigFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  // Allow picking the same file again later.
  input.value = ''
  if (!file) return

  if (file.size > MAX_SSH_CONFIG_BYTES) {
    useToast().add({
      title: 'SSH config file is too large',
      description: `"${file.name}" is larger than 512 KB, so nothing was imported.`,
      color: 'error'
    })
    return
  }

  let text: string
  try {
    text = await file.text()
  } catch (error) {
    useToast().add({ title: 'Could not read SSH config file', description: String(error), color: 'error' })
    return
  }

  const parsed = parseSshConfig(text)
  const existingKeys = new Set(
    links.value
      .filter((l) => isSshLink(l))
      .map((l) => canonicalSshKey(l.url))
      .filter((key): key is string => !!key)
  )

  const entries: SshConfigEntry[] = []
  const problems: SshConfigProblem[] = [...parsed.problems]
  for (const entry of parsed.entries) {
    const key = canonicalSshKey(entry.url)
    if (key && existingKeys.has(key)) {
      problems.push({
        kind: 'skipped',
        message: `"${entry.alias}" (${entry.url}) already exists in Archie — skipped`
      })
    } else {
      entries.push(entry)
    }
  }

  importFileName.value = file.name
  importEntries.value = entries
  importProblems.value = problems
  importFailures.value = []
  importOpen.value = true
}

async function importSshLinks() {
  if (importErrors.value.length || !importEntries.value.length) return
  importingSsh.value = true
  const result = await createLinks(
    importEntries.value.map((entry) => ({
      title: entry.title,
      url: entry.url,
      type: 'ssh',
      monitor_enabled: false
    }))
  )
  importingSsh.value = false

  if (result.failures.length) {
    importFailures.value = result.failures
    // Keep only the failed entries so they can be retried; created links
    // have already been refreshed into the list behind the modal.
    const failedUrls = new Set(result.failures.map((f) => f.url))
    importEntries.value = importEntries.value.filter((entry) => failedUrls.has(entry.url))
    useToast().add({
      title: result.created
        ? `Imported ${result.created} SSH ${result.created === 1 ? 'link' : 'links'}, ${result.failures.length} failed`
        : 'SSH import failed',
      description: result.failures.map((f) => `${f.title}: ${f.message}`).join('\n'),
      color: 'error'
    })
    return
  }

  importOpen.value = false
  useToast().add({
    title: `Imported ${result.created} SSH ${result.created === 1 ? 'link' : 'links'}`,
    color: 'success'
  })
}

async function remove(link: LinksRecord) {
  if (confirm(`Remove "${link.title}"?`)) await deleteLink(link.id)
}

/* Drag and drop (All mode) */
const draggingId = ref<string | null>(null)
const dragOverGroup = ref<string | null>(null)

function onDragStart(id: string) {
  draggingId.value = id
}
function onDragEnd() {
  draggingId.value = null
  dragOverGroup.value = null
}
function onDragOver(sectionKey: string) {
  dragOverGroup.value = sectionKey
}
function onDragLeave(sectionKey: string) {
  if (dragOverGroup.value === sectionKey) dragOverGroup.value = null
}
async function onDrop(groupValue: string) {
  const id = draggingId.value
  dragOverGroup.value = null
  draggingId.value = null
  if (!id) return
  const link = links.value.find(l => l.id === id)
  if (!link) return
  const current = (link.group || '').trim()
  if (current === (groupValue || '').trim()) return
  await setLinkGroup(id, groupValue)
}

/* Group modal */
const groupModalOpen = ref(false)
const groupModalMode = ref<'create' | 'edit'>('create')
const groupSaving = ref(false)
const groupForm = reactive({
  originalName: '',
  name: '',
  selectedIds: [] as string[],
  preselectLinkId: '' as string | ''
})

function openGroupModal(existingName?: string, preselectLinkId?: string) {
  groupModalMode.value = existingName ? 'edit' : 'create'
  groupForm.originalName = existingName || ''
  groupForm.name = existingName || ''
  groupForm.preselectLinkId = preselectLinkId || ''
  const selected = new Set<string>()
  if (existingName) {
    for (const l of links.value) {
      if ((l.group || '').trim() === existingName) selected.add(l.id)
    }
  }
  if (preselectLinkId) selected.add(preselectLinkId)
  groupForm.selectedIds = Array.from(selected)
  groupModalOpen.value = true
}

function toggleGroupLink(id: string, checked: boolean) {
  const set = new Set(groupForm.selectedIds)
  if (checked) set.add(id)
  else set.delete(id)
  groupForm.selectedIds = Array.from(set)
}

async function saveGroup() {
  const name = groupForm.name.trim()
  if (!name) {
    useToast().add({ title: 'Group name is required', color: 'error' })
    return
  }
  // Prevent accidental collision with the reserved "no group" label by allowing it? Better allow any name; UI uses key.
  groupSaving.value = true
  try {
    const selected = new Set(groupForm.selectedIds)
    const original = groupForm.originalName.trim()
    const updates: Promise<any>[] = []

    for (const link of links.value) {
      const current = (link.group || '').trim()
      const shouldBeIn = selected.has(link.id)
      if (shouldBeIn && current !== name) {
        updates.push(pb.collection('links').update(link.id, { group: name }))
      } else if (!shouldBeIn && original && current === original && name === original) {
        // unchecked from existing group during edit (same name) => remove from group
        updates.push(pb.collection('links').update(link.id, { group: '' }))
      } else if (!shouldBeIn && original && current === original && name !== original) {
        // renaming group: unchecked items are removed from the group
        updates.push(pb.collection('links').update(link.id, { group: '' }))
      }
    }

    // If renaming, also move any selected items that were in old group (handled above) and any remaining old-group items that stayed checked.
    // Also handle case where group renamed but some links not in selected set still had old name (they were removed above) - OK.

    await Promise.all(updates)
    await fetchLinks()
    useToast().add({ title: groupModalMode.value === 'create' ? 'Group created' : 'Group updated', color: 'success' })
    groupModalOpen.value = false
  } catch (error) {
    useToast().add({ title: 'Could not save group', description: String(error), color: 'error' })
  } finally {
    groupSaving.value = false
  }
}

async function deleteGroup(name: string) {
  const target = (name || '').trim()
  if (!target) return
  if (!confirm(`Delete group "${target}"? Links will be kept and moved to "No group".`)) return
  groupSaving.value = true
  try {
    const updates = links.value
      .filter(l => (l.group || '').trim() === target)
      .map(l => pb.collection('links').update(l.id, { group: '' }))
    await Promise.all(updates)
    await fetchLinks()
    useToast().add({ title: 'Group deleted', color: 'success' })
    groupModalOpen.value = false
  } catch (error) {
    useToast().add({ title: 'Could not delete group', description: String(error), color: 'error' })
  } finally {
    groupSaving.value = false
  }
}

/* Search launcher shortcut: Ctrl/Cmd+Space toggles the search tool */
function onSearchShortcut(event: KeyboardEvent) {
  if (event.code !== 'Space' || (!event.ctrlKey && !event.metaKey)) return
  if (event.repeat) {
    event.preventDefault()
    return
  }
  if (searchOpen.value) {
    event.preventDefault()
    searchOpen.value = false
  } else if (!formOpen.value && !groupModalOpen.value) {
    event.preventDefault()
    searchOpen.value = true
  }
}

watch(searchOpen, (isOpen, wasOpen) => {
  if (wasOpen && !isOpen) searchTriggerRef.value?.focus()
})

let pollTimer: ReturnType<typeof setInterval> | null = null

onMounted(() => {
  document.addEventListener('keydown', onSearchShortcut)
  fetchLinks()

  // Poll so backend monitor results (and up -> down transitions) are picked up
  // while the app is open, including when installed as a PWA.
  pollTimer = setInterval(() => {
    if (document.visibilityState === 'visible' && user.value) fetchLinks()
  }, 30000)
})

onBeforeUnmount(() => {
  document.removeEventListener('keydown', onSearchShortcut)
  if (pollTimer) {
    clearInterval(pollTimer)
    pollTimer = null
  }
})

// Keep the list fresh when returning to the tab (status updates, other edits).
useEventListener(document, 'visibilitychange', () => {
  if (document.visibilityState === 'visible' && user.value) fetchLinks()
})
</script>
