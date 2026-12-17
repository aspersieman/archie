<template>
  <div class="min-h-dvh bg-neutral-50 dark:bg-neutral-950">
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
          icon="i-lucide-plus"
          label="Add link"
          @click="openCreate"
        />
        <UDropdownMenu :items="userMenuItems">
          <UButton
            variant="ghost"
            class="text-white/90 hover:bg-white/10 hover:text-white"
            icon="i-lucide-circle-user-round"
            aria-label="Account menu"
          />
        </UDropdownMenu>
      </div>
    </header>

    <main class="mx-auto max-w-6xl px-4 py-8 sm:py-12">
      <div class="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold tracking-tight sm:text-3xl">Your links</h1>
          <p class="text-muted mt-1 text-sm">
            {{ links.length }} {{ links.length === 1 ? 'link' : 'links' }} on your home screen
          </p>
        </div>
        <UInput
          v-model="search"
          icon="i-lucide-search"
          placeholder="Find a link…"
          class="w-full sm:w-64"
        />
      </div>

      <div
        v-if="loading && !links.length"
        class="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8"
      >
        <USkeleton v-for="n in 12" :key="n" class="aspect-square w-full rounded-2xl" />
      </div>

      <UEmpty
        v-else-if="!filteredLinks.length"
        icon="i-lucide-link-2"
        :title="search ? 'No matching links' : 'No links yet'"
        :description="search ? 'Try a different search.' : 'Add your first link to get started.'"
      >
        <UButton v-if="!search" label="Add a link" icon="i-lucide-plus" @click="openCreate" />
      </UEmpty>

      <div v-else class="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
        <div v-for="link in filteredLinks" :key="link.id" class="group relative">
          <a
            :href="normalizeUrl(link.url)"
            target="_blank"
            rel="noopener noreferrer"
            class="flex aspect-square w-full flex-col overflow-hidden rounded-2xl border border-neutral-200/80 bg-white text-center shadow-[0_2px_10px_rgba(0,0,0,0.04)] ring-1 ring-neutral-950/5 transition-all duration-200 hover:-translate-y-1 hover:border-neutral-300/80 hover:shadow-lg hover:ring-neutral-950/10 active:scale-[0.97] dark:border-white/10 dark:bg-neutral-900 dark:shadow-none dark:ring-white/5 dark:hover:border-white/20 dark:hover:ring-white/10"
          >
            <!-- Top half: website preview -->
            <div class="relative h-[58%] w-full overflow-hidden bg-neutral-100 dark:bg-neutral-800">
              <img
                v-if="previewUrl(link) && !brokenPreviews[link.id]"
                :src="previewUrl(link)!"
                :alt="`${link.title} preview`"
                class="h-full w-full object-cover"
                loading="lazy"
                referrerpolicy="no-referrer"
                @error="onPreviewError(link.id)"
              />
              <div
                v-else
                class="flex h-full w-full items-center justify-center bg-gradient-to-br from-neutral-100 via-neutral-50 to-neutral-200 dark:from-neutral-800 dark:via-neutral-900 dark:to-black"
              >
                <img
                  v-if="faviconUrl(link)"
                  :src="faviconUrl(link)!"
                  :alt="link.title"
                  class="size-10 object-contain opacity-90 sm:size-12"
                  @error="onFaviconError($event, link)"
                />
                <span
                  v-else
                  class="bg-gradient-to-br from-neutral-600 to-neutral-400 bg-clip-text text-3xl font-semibold text-transparent dark:from-neutral-200 dark:to-neutral-400 sm:text-4xl"
                >
                  {{ glyph(link) }}
                </span>
              </div>
              <span
                v-if="link.monitor_enabled"
                class="absolute top-1.5 right-1.5 flex items-center justify-center"
                :title="monitorTitle(link)"
              >
                <span class="relative inline-flex size-3.5 items-center justify-center">
                  <span
                    v-if="monitorPulsing(link)"
                    class="absolute inline-flex h-full w-full rounded-full animate-ping"
                    :class="monitorPingClass(link)"
                    style="animation-duration: 1.6s; opacity: 0.55;"
                  />
                  <span
                    v-if="monitorPulsing(link)"
                    class="absolute inline-flex h-4 w-4 rounded-full blur-[2px]"
                    :class="monitorGlowClass(link)"
                    style="opacity: 0.45;"
                  />
                  <span
                    class="relative inline-flex size-3 rounded-full ring-2 ring-white dark:ring-neutral-900"
                    :class="monitorDotClass(link)"
                  />
                  <UIcon
                    v-if="!link.last_checked && link.monitor_enabled"
                    name="i-lucide-loader-circle"
                    class="absolute size-3 animate-spin text-neutral-600 dark:text-neutral-300"
                  />
                </span>
              </span>
            </div>
            <!-- Bottom half: link name -->
            <div class="flex h-[42%] w-full items-center justify-center px-2 py-2">
              <span class="line-clamp-2 w-full text-[11px] leading-snug font-semibold tracking-tight text-neutral-800 sm:text-xs dark:text-neutral-100">
                {{ link.title }}
              </span>
            </div>
          </a>
          <UDropdownMenu :items="linkMenuItems(link)" class="absolute top-1.5 left-1.5">
            <button
              class="flex size-6 items-center justify-center rounded-full border border-neutral-200/80 bg-white/90 text-neutral-500 opacity-0 shadow-sm backdrop-blur transition-opacity group-hover:opacity-100 focus:opacity-100 dark:border-white/10 dark:bg-neutral-800/90 dark:text-neutral-300"
              aria-label="Link options"
            >
              <UIcon name="i-lucide-ellipsis" class="size-4" />
            </button>
          </UDropdownMenu>
        </div>
      </div>
    </main>

    <UModal v-model:open="formOpen" :title="editing ? 'Edit link' : 'Add a link'">
      <template #body>
        <UForm :schema="linkSchema" :state="form" class="space-y-4" @submit="save">
          <UFormField label="Title" name="title">
            <UInput v-model="form.title" placeholder="My website" class="w-full" />
          </UFormField>
          <UFormField label="URL" name="url">
            <UInput v-model="form.url" placeholder="https://example.com" class="w-full" />
          </UFormField>
          <div class="flex items-center justify-between rounded-lg border border-dimmed p-3">
            <div>
              <p class="text-sm font-medium">Monitor this link</p>
              <p class="text-muted text-xs">Check every 2 minutes and show its status.</p>
            </div>
            <USwitch v-model="form.monitor_enabled" />
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <UButton type="button" variant="ghost" color="neutral" label="Cancel" @click="formOpen = false" />
            <UButton type="submit" :label="editing ? 'Save' : 'Add link'" :loading="saving" />
          </div>
        </UForm>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import * as z from 'zod'
import type { FormSubmitEvent, DropdownMenuItem } from '@nuxt/ui'
import type { LinksRecord } from '@@/types/pocketbase'

definePageMeta({ middleware: 'auth' })

const { pb, user } = usePocketbase()
const { signOut } = useAuth()
const { links, loading, fetchLinks, createLink, updateLink, deleteLink } = useLinks()

const search = ref('')
const formOpen = ref(false)
const editing = ref<string | null>(null)
const saving = ref(false)
const brokenFavicons = reactive<Record<string, boolean>>({})
const brokenPreviews = reactive<Record<string, boolean>>({})

const form = reactive({
  title: '',
  url: '',
  monitor_enabled: false
})

const linkSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  url: z.url('Enter a valid URL')
})

const filteredLinks = computed(() => {
  const term = search.value.trim().toLowerCase()
  if (!term) return links.value
  return links.value.filter(
    link =>
      link.title.toLowerCase().includes(term) || link.url.toLowerCase().includes(term)
  )
})

const userMenuItems = computed<DropdownMenuItem[][]>(() => [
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
  return [
    [
      { label: 'Open link', icon: 'i-lucide-external-link', onSelect: () => openLink(link) },
      { label: 'Edit', icon: 'i-lucide-pencil', onSelect: () => openEdit(link) },
      {
        label: link.monitor_enabled ? 'Stop monitoring' : 'Monitor',
        icon: 'i-lucide-activity',
        onSelect: () =>
          updateLink(link.id, { monitor_enabled: !link.monitor_enabled })
      },
      { label: 'Delete', icon: 'i-lucide-trash-2', color: 'error' as const, onSelect: () => remove(link) }
    ]
  ]
}

function normalizeUrl(url: string) {
  if (!/^https?:\/\//i.test(url)) return `https://${url}`
  return url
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
  if (link.icon || brokenFavicons[link.id]) return null
  try {
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(hostname(link.url))}&sz=128`
  } catch {
    return null
  }
}

function previewUrl(link: LinksRecord) {
  if (brokenPreviews[link.id]) return null
  const url = normalizeUrl(link.url)
  // thum.io generates a website screenshot; if it cannot be loaded we fall
  // back to the favicon/glyph on the client via onPreviewError.
  return `https://image.thum.io/get/width/480/noanimate/${url}`
}

function onPreviewError(id: string) {
  brokenPreviews[id] = true
}

function monitorTitle(link: LinksRecord) {
  if (!link.monitor_enabled) return ''
  if (!link.last_checked) return 'Monitoring enabled — not checked yet'
  return link.is_up ? 'Up' : 'Down'
}

function monitorPulsing(link: LinksRecord) {
  return link.monitor_enabled && !!link.last_checked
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

function onFaviconError(_event: Event, link: LinksRecord) {
  brokenFavicons[link.id] = true
}

function openLink(link: LinksRecord) {
  window.open(normalizeUrl(link.url), '_blank', 'noopener,noreferrer')
}

function openCreate() {
  editing.value = null
  form.title = ''
  form.url = ''
  form.monitor_enabled = false
  formOpen.value = true
}

function openEdit(link: LinksRecord) {
  editing.value = link.id
  form.title = link.title
  form.url = link.url
  form.monitor_enabled = link.monitor_enabled
  formOpen.value = true
}

async function save(event: FormSubmitEvent<z.output<typeof linkSchema>>) {
  saving.value = true
  const payload = {
    title: event.data.title.trim(),
    url: normalizeUrl(event.data.url.trim()),
    monitor_enabled: form.monitor_enabled
  }
  if (editing.value) {
    await updateLink(editing.value, payload)
  } else {
    await createLink(payload)
  }
  saving.value = false
  formOpen.value = false
}

async function remove(link: LinksRecord) {
  if (confirm(`Remove "${link.title}"?`)) await deleteLink(link.id)
}

let pollTimer: ReturnType<typeof setInterval> | null = null

onMounted(() => {
  fetchLinks()

  // Poll so backend monitor results (and up -> down transitions) are picked up
  // while the app is open, including when installed as a PWA.
  pollTimer = setInterval(() => {
    if (document.visibilityState === 'visible' && user.value) fetchLinks()
  }, 30000)
})

onBeforeUnmount(() => {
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
