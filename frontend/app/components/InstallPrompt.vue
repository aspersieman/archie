<template>
  <div
    v-if="canPrompt"
    class="fixed inset-x-0 bottom-0 z-50 p-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] md:hidden"
  >
    <div
      class="mx-auto flex max-w-lg items-center gap-3 rounded-xl border border-neutral-200 bg-white p-3 shadow-lg dark:border-neutral-800 dark:bg-neutral-900"
    >
      <img src="/logo.png" alt="" class="size-12 rounded-lg object-cover" />
      <div class="min-w-0 flex-1">
        <p class="text-sm font-semibold text-neutral-900 dark:text-white">Install Archie</p>
        <p v-if="platform === 'ios'" class="text-xs text-neutral-500 dark:text-neutral-400">
          Tap <UIcon name="i-lucide-share" class="mx-0.5 inline size-4 align-text-bottom" /> then
          <span class="font-medium text-neutral-700 dark:text-neutral-300">Add to Home Screen</span>.
        </p>
        <p v-else class="text-xs text-neutral-500 dark:text-neutral-400">
          Add to your home screen for quick access.
        </p>
      </div>
      <UButton
        v-if="platform !== 'ios'"
        size="sm"
        label="Install"
        @click="install"
      />
      <button
        class="shrink-0 p-1.5 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300"
        aria-label="Dismiss"
        @click="dismiss"
      >
        <UIcon name="i-lucide-x" class="size-5" />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
const { platform, canPrompt, install, dismiss } = usePwaInstall()
</script>