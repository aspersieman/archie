<template>
  <Transition name="archie-search">
    <div
      v-if="open"
      class="fixed inset-0 z-[70] flex items-start justify-center px-3 pt-[5dvh] sm:px-4 sm:pt-[9dvh]"
      @keydown="onKeydown"
    >
      <div
        class="absolute inset-0 bg-[#0b172d]/70 backdrop-blur-[3px]"
        aria-hidden="true"
        @click="close"
      />
      <section
        ref="panelRef"
        role="dialog"
        aria-modal="true"
        aria-label="Search links"
        class="search-panel relative flex max-h-[86dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b from-[#1c3461] to-[#10213f] shadow-2xl shadow-black/50 ring-1 ring-black/40"
        @mousemove="onMouseMove"
      >
        <div class="flex flex-col items-center px-4 pt-4 sm:px-6 sm:pt-5">
          <div ref="mascotRef" class="w-32 shrink-0 sm:w-44">
            <ArchieMascot :gaze-x="gaze.x" :gaze-y="gaze.y" />
          </div>

          <div class="relative mt-1 w-full">
            <UIcon
              name="i-lucide-search"
              class="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-white/45"
            />
            <input
              ref="inputRef"
              v-model="query"
              type="text"
              role="combobox"
              aria-expanded="true"
              aria-controls="archie-search-results"
              :aria-activedescendant="activeOptionId"
              aria-label="Search links"
              autocomplete="off"
              spellcheck="false"
              placeholder="Search your links…"
              class="w-full rounded-xl border border-white/15 bg-[#0b172d]/60 py-3 pl-12 pr-11 text-base text-white shadow-inner outline-none transition-shadow placeholder:text-white/40 focus:border-orange-400/70 focus:ring-2 focus:ring-orange-400/40"
              @input="updateCaretGaze"
              @keyup="updateCaretGaze"
              @click="updateCaretGaze"
              @focus="updateCaretGaze"
              @select="updateCaretGaze"
            />
            <button
              v-if="query"
              type="button"
              aria-label="Clear search"
              class="absolute right-3 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded-full text-white/50 transition-colors hover:bg-white/10 hover:text-white"
              @click="clearQuery"
            >
              <UIcon name="i-lucide-x" class="size-4" />
            </button>
          </div>
        </div>

        <div
          ref="listRef"
          id="archie-search-results"
          role="listbox"
          aria-label="Matching links"
          class="mt-3 min-h-0 flex-1 overflow-y-auto px-3 pb-3 sm:px-4"
        >
          <div
            v-for="(link, idx) in results"
            :id="`archie-search-option-${link.id}`"
            :key="link.id"
            role="option"
            :aria-selected="idx === activeIndex"
            class="search-item flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 transition-colors duration-100"
            :class="
              idx === activeIndex
                ? 'bg-orange-400/15 ring-1 ring-orange-300/40'
                : 'ring-1 ring-transparent hover:bg-white/5'
            "
            :style="{ animationDelay: `${Math.min(idx, 8) * 24}ms` }"
            @mouseenter="activeIndex = idx"
            @click="openLink(link)"
          >
            <span
              class="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-lg ring-1 ring-white/20"
              :class="showFavicon(link) ? 'bg-white' : 'bg-gradient-to-br from-[#f08a2e] to-[#c75f16]'"
            >
              <img
                v-if="showFavicon(link)"
                :src="faviconSrc(link)"
                :alt="`${link.title} icon`"
                class="size-7 object-contain"
                loading="lazy"
                referrerpolicy="no-referrer"
                @error="brokenFavicons[link.id] = true"
              />
              <UIcon
                v-else-if="isSshLink(link)"
                name="i-lucide-terminal"
                class="size-6 text-white"
                aria-label="SSH link"
              />
              <span v-else class="text-lg font-bold text-white">{{ glyph(link) }}</span>
            </span>

            <span class="min-w-0 flex-1">
              <span class="flex items-center gap-2">
                <span class="truncate text-[15px] font-semibold text-white">{{ link.title }}</span>
                <span
                  v-if="link.monitor_enabled && !isSshLink(link)"
                  class="size-2 shrink-0 rounded-full"
                  :class="monitorDotClass(link)"
                  :title="monitorTitle(link)"
                />
              </span>
              <span class="block truncate text-[13px] text-white/55">{{ displayUrl(link) }}</span>
            </span>

            <span
              v-if="link.group"
              class="hidden shrink-0 rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-medium text-white/60 sm:inline"
            >
              {{ link.group }}
            </span>
            <UIcon
              :name="idx === activeIndex ? 'i-lucide-corner-down-left' : 'i-lucide-arrow-up-right'"
              class="size-4 shrink-0 transition-colors"
              :class="idx === activeIndex ? 'text-orange-300' : 'text-white/25'"
            />
          </div>

          <div v-if="!results.length" class="px-4 py-10 text-center">
            <p class="text-sm font-medium text-white/85">
              {{ links.length ? `No links match “${query.trim()}”` : 'No links yet' }}
            </p>
            <p class="mt-1 text-sm text-white/45">
              {{
                links.length
                  ? 'Try a different search.'
                  : 'Add a link from the home screen and it will show up here.'
              }}
            </p>
          </div>
        </div>

        <div
          class="flex items-center justify-between gap-3 border-t border-white/10 px-5 py-2.5 text-[11px] text-white/45 sm:px-6"
        >
          <span class="flex items-center gap-4">
            <span class="flex items-center gap-1.5">
              <kbd class="search-kbd">↑</kbd>
              <kbd class="search-kbd">↓</kbd>
              <span>navigate</span>
            </span>
            <span class="hidden items-center gap-1.5 sm:flex">
              <kbd class="search-kbd">↵</kbd>
              <span>open</span>
            </span>
            <span class="hidden items-center gap-1.5 sm:flex">
              <kbd class="search-kbd">esc</kbd>
              <span>close</span>
            </span>
          </span>
          <span>{{ results.length }} {{ results.length === 1 ? 'match' : 'matches' }}</span>
        </div>
      </section>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import type { LinksRecord } from '@@/types/pocketbase'
import { isSshLink, normalizeLinkUrl } from '~/utils/links'

const props = defineProps<{
  links: LinksRecord[]
  open: boolean
}>()

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void
  (e: 'open-link', link: LinksRecord): void
}>()

const query = ref('')
const activeIndex = ref(0)
const brokenFavicons = reactive<Record<string, boolean>>({})
const gaze = reactive({ x: 0, y: 0.35 })

const inputRef = ref<HTMLInputElement | null>(null)
const panelRef = ref<HTMLElement | null>(null)
const listRef = ref<HTMLElement | null>(null)
const mascotRef = ref<HTMLElement | null>(null)

const results = computed(() => {
  const term = query.value.trim().toLowerCase()
  if (!term) return [...props.links]

  const scored: Array<{ link: LinksRecord; score: number }> = []
  for (const link of props.links) {
    const title = (link.title || '').toLowerCase()
    const host = hostname(link.url).toLowerCase()
    const url = (link.url || '').toLowerCase()
    const group = (link.group || '').toLowerCase()
    let score = -1
    if (title.startsWith(term)) score = 0
    else if (title.includes(term)) score = 1
    else if (host.includes(term)) score = 2
    else if (url.includes(term)) score = 3
    else if (group.includes(term)) score = 4
    if (score >= 0) scored.push({ link, score })
  }
  scored.sort((a, b) => a.score - b.score || a.link.title.localeCompare(b.link.title))
  return scored.map((s) => s.link)
})

const activeOptionId = computed(() =>
  results.value[activeIndex.value] ? `archie-search-option-${results.value[activeIndex.value]!.id}` : undefined
)

watch(query, () => {
  activeIndex.value = 0
  if (listRef.value) listRef.value.scrollTop = 0
})

watch(results, (list) => {
  if (activeIndex.value >= list.length) activeIndex.value = Math.max(0, list.length - 1)
})

watch(activeIndex, async () => {
  await nextTick()
  const el = results.value[activeIndex.value]
    ? document.getElementById(`archie-search-option-${results.value[activeIndex.value]!.id}`)
    : null
  el?.scrollIntoView({ block: 'nearest' })
})

let previousOverflow = ''
watch(
  () => props.open,
  async (isOpen) => {
    if (isOpen) {
      query.value = ''
      activeIndex.value = 0
      gaze.x = 0
      gaze.y = 0.35
      previousOverflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      await nextTick()
      inputRef.value?.focus()
      inputRef.value?.select()
      updateCaretGaze()
    } else {
      document.body.style.overflow = previousOverflow
    }
  }
)

onBeforeUnmount(() => {
  if (props.open) document.body.style.overflow = previousOverflow
})

function close() {
  emit('update:open', false)
}

function openLink(link: LinksRecord) {
  emit('open-link', link)
  close()
}

function clearQuery() {
  query.value = ''
  nextTick(() => {
    inputRef.value?.focus()
    updateCaretGaze()
  })
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault()
    const count = results.value.length
    if (!count) return
    activeIndex.value =
      event.key === 'ArrowDown'
        ? (activeIndex.value + 1) % count
        : (activeIndex.value - 1 + count) % count
  } else if (event.key === 'Enter') {
    const link = results.value[activeIndex.value]
    if (link) {
      event.preventDefault()
      openLink(link)
    }
  } else if (event.key === 'Escape') {
    event.preventDefault()
    close()
  }
}

function clamp(value: number, min = -1, max = 1) {
  return Math.min(max, Math.max(min, value))
}

// Archie's gaze follows the mouse anywhere over the panel...
function onMouseMove(event: MouseEvent) {
  const mascot = mascotRef.value
  if (!mascot) return
  const rect = mascot.getBoundingClientRect()
  const centerX = rect.left + rect.width / 2
  const centerY = rect.top + rect.height / 2
  gaze.x = clamp((event.clientX - centerX) / 260)
  gaze.y = clamp((event.clientY - centerY) / 220, -0.6, 1)
}

// ...and while typing it follows the text caret across the search box.
function updateCaretGaze() {
  const input = inputRef.value
  const mascot = mascotRef.value
  const panel = panelRef.value
  if (!input || !mascot || !panel) return

  const pos = input.selectionStart ?? query.value.length
  const before = query.value.slice(0, pos)
  const style = getComputedStyle(input)
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
  const textPx = ctx.measureText(before).width
  const startPx = Number.parseFloat(style.paddingLeft) || 0

  const inputRect = input.getBoundingClientRect()
  const mascotRect = mascot.getBoundingClientRect()
  const mascotCenterX = mascotRect.left + mascotRect.width / 2
  const caretX = inputRect.left + startPx + textPx
  // Amplified relative to the panel width so each keystroke visibly moves his eyes.
  gaze.x = clamp((caretX - mascotCenterX) / Math.max(120, panel.clientWidth * 0.22))
  gaze.y = 0.55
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

function displayUrl(link: LinksRecord) {
  if (isSshLink(link)) {
    return normalizeLinkUrl(link.url, 'ssh').replace(/\/$/, '')
  }
  return normalizeUrl(link.url).replace(/^https?:\/\//i, '').replace(/\/$/, '')
}

function glyph(link: LinksRecord) {
  const name = (link.title || hostname(link.url) || '?').trim()
  return name.charAt(0).toUpperCase()
}

function showFavicon(link: LinksRecord) {
  return !link.icon && !isSshLink(link) && !brokenFavicons[link.id]
}

function faviconSrc(link: LinksRecord) {
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(hostname(link.url))}&sz=128`
}

function monitorTitle(link: LinksRecord) {
  if (!link.last_checked) return 'Monitoring enabled — not checked yet'
  return link.is_up ? 'Up' : 'Down'
}

function monitorDotClass(link: LinksRecord) {
  if (!link.last_checked) return 'bg-neutral-400'
  return link.is_up ? 'bg-emerald-400' : 'bg-red-400'
}
</script>

<style scoped>
.search-kbd {
  border: 1px solid rgba(255, 255, 255, 0.15);
  background: rgba(255, 255, 255, 0.1);
  border-radius: 0.25rem;
  padding: 0.125rem 0.375rem;
  font-family: inherit;
  font-size: 10px;
  font-weight: 500;
  line-height: 1;
  color: rgba(255, 255, 255, 0.6);
}

.search-panel {
  animation: archie-search-in 280ms cubic-bezier(0.16, 1, 0.3, 1);
}

.search-item {
  animation: archie-search-item-in 220ms cubic-bezier(0.16, 1, 0.3, 1) both;
}

.archie-search-enter-active,
.archie-search-leave-active {
  transition: opacity 200ms ease;
}

.archie-search-leave-active .search-panel {
  animation: archie-search-out 180ms ease-in forwards;
}

.archie-search-enter-from,
.archie-search-leave-to {
  opacity: 0;
}

@keyframes archie-search-in {
  from {
    opacity: 0;
    transform: translateY(-18px) scale(0.97);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes archie-search-out {
  from {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
  to {
    opacity: 0;
    transform: translateY(-10px) scale(0.98);
  }
}

@keyframes archie-search-item-in {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .search-panel,
  .search-item,
  .archie-search-leave-active .search-panel {
    animation: none;
    transition: none;
  }

  .archie-search-enter-active,
  .archie-search-leave-active {
    transition: none;
  }
}
</style>
