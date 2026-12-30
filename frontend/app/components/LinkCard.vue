<template>
  <div class="group relative">
    <a
      :href="href"
      :target="isSsh ? undefined : '_blank'"
      :rel="isSsh ? undefined : 'noopener noreferrer'"
      class="flex aspect-square w-full flex-col overflow-hidden rounded-2xl border border-neutral-200/80 bg-white text-center shadow-[0_2px_10px_rgba(0,0,0,0.04)] ring-1 ring-neutral-950/5 transition-all duration-200 hover:-translate-y-1 hover:border-neutral-300/80 hover:shadow-lg hover:ring-neutral-950/10 active:scale-[0.97] dark:border-white/10 dark:bg-neutral-900 dark:shadow-none dark:ring-white/5 dark:hover:border-white/20 dark:hover:ring-white/10"
      :draggable="draggable"
      @dragstart="$emit('dragstart', $event)"
      @dragend="$emit('dragend', $event)"
      @click="$emit('open', $event)"
    >
      <!-- Top half: website preview -->
      <div class="relative h-[58%] w-full overflow-hidden bg-neutral-100 dark:bg-neutral-800">
        <img
          v-if="previewUrl && !brokenPreview && !isSsh"
          :src="previewUrl"
          :alt="`${link.title} preview`"
          class="pointer-events-none h-full w-full object-cover"
          loading="lazy"
          referrerpolicy="no-referrer"
          @error="$emit('preview-error')"
        />
        <div
          v-else
          class="flex h-full w-full items-center justify-center bg-gradient-to-br from-neutral-100 via-neutral-50 to-neutral-200 dark:from-neutral-800 dark:via-neutral-900 dark:to-black"
        >
          <UIcon
            v-if="isSsh"
            name="i-lucide-terminal"
            class="size-10 text-neutral-500 sm:size-12 dark:text-neutral-300"
            aria-label="SSH link"
          />
          <img
            v-else-if="faviconUrl"
            :src="faviconUrl"
            :alt="link.title"
            class="size-10 object-contain opacity-90 sm:size-12"
            @error="$emit('favicon-error')"
          />
          <span
            v-else
            class="bg-gradient-to-br from-neutral-600 to-neutral-400 bg-clip-text text-3xl font-semibold text-transparent dark:from-neutral-200 dark:to-neutral-400 sm:text-4xl"
          >
            {{ glyph }}
          </span>
        </div>
        <span
          v-if="link.monitor_enabled && !isSsh"
          class="absolute top-1.5 right-1.5 flex items-center justify-center"
          :title="monitorTitle"
        >
          <span class="relative inline-flex size-3.5 items-center justify-center">
            <span
              v-if="monitorPulsing"
              class="absolute inline-flex h-full w-full rounded-full animate-ping"
              :class="monitorPingClass"
              style="animation-duration: 1.6s; opacity: 0.55;"
            />
            <span
              v-if="monitorPulsing"
              class="absolute inline-flex h-4 w-4 rounded-full blur-[2px]"
              :class="monitorGlowClass"
              style="opacity: 0.45;"
            />
            <span
              class="relative inline-flex size-3 rounded-full ring-2 ring-white dark:ring-neutral-900"
              :class="monitorDotClass"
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
      <div class="flex h-[42%] bg-[var(--archie-navy)] w-full items-center justify-center px-2 py-2">
        <span class="line-clamp-2 w-full text-[11px] leading-snug font-semibold tracking-tight text-neutral-800 sm:text-xs dark:text-neutral-100">
          {{ link.title }}
        </span>
      </div>
    </a>
    <UDropdownMenu :items="menuItems" class="absolute top-1.5 left-1.5">
      <button
        class="flex size-6 items-center justify-center rounded-full border border-neutral-200/80 bg-white/90 text-neutral-500 opacity-0 shadow-sm backdrop-blur transition-opacity group-hover:opacity-100 focus:opacity-100 dark:border-white/10 dark:bg-neutral-800/90 dark:text-neutral-300"
        aria-label="Link options"
        @click.prevent.stop
      >
        <UIcon name="i-lucide-ellipsis" class="size-4" />
      </button>
    </UDropdownMenu>
  </div>
</template>

<script setup lang="ts">
import type { DropdownMenuItem } from '@nuxt/ui'
import type { LinksRecord } from '@@/types/pocketbase'
import { isSshLink, normalizeLinkUrl } from '~/utils/links'

const props = defineProps<{
  link: LinksRecord
  previewUrl: string | null
  faviconUrl: string | null
  glyph: string
  brokenPreview: boolean
  monitorTitle: string
  monitorPulsing: boolean
  monitorDotClass: string
  monitorPingClass: string
  monitorGlowClass: string
  menuItems: DropdownMenuItem[][]
  draggable?: boolean
}>()

defineEmits<{
  (e: 'open', event: MouseEvent): void
  (e: 'preview-error'): void
  (e: 'favicon-error'): void
  (e: 'dragstart', event: DragEvent): void
  (e: 'dragend', event: DragEvent): void
}>()

const isSsh = computed(() => isSshLink(props.link))
const href = computed(() => normalizeLinkUrl(props.link.url, props.link.type))
</script>
