<template>
  <div>
    <div class="flex h-44 items-end gap-3">
      <div v-for="(label, i) in labels" :key="label" class="flex h-full flex-1 flex-col justify-end">
        <div class="flex flex-1 items-end justify-center gap-1">
          <div
            v-for="s in series"
            :key="s.name"
            class="w-full max-w-8 rounded-t"
            :class="s.class"
            :style="{ height: `${(s.values[i] || 0) / max * 100}%` }"
            :title="`${s.name}: ${format(s.values[i] || 0)}`"
          />
        </div>
        <p class="mt-1 text-center text-xs text-muted">{{ label }}</p>
      </div>
    </div>
    <div class="mt-3 flex gap-4 text-xs text-muted">
      <span v-for="s in series" :key="s.name" class="flex items-center gap-1">
        <span class="inline-block size-3 rounded" :class="s.class" /> {{ s.name }}
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{
  labels: string[]
  series: { name: string, class: string, values: number[] }[]
  format: (n: number) => string
}>()

const max = computed(() => Math.max(1e-9, ...props.series.flatMap(s => s.values)))
</script>
