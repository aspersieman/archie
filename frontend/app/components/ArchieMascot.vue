<template>
  <div
    class="relative aspect-[502/563] w-full select-none"
    role="img"
    aria-label="Archie, the ginger cat"
  >
    <img
      src="/logo.png"
      alt=""
      aria-hidden="true"
      draggable="false"
      class="pointer-events-none absolute inset-0 h-full w-full object-contain"
    />
    <!-- Movable eyes overlaid on the painted logo: each iris clips its pupil,
         so the pupils can follow the gaze without spilling onto the fur. -->
    <div
      v-for="eye in eyes"
      :key="eye.id"
      class="absolute overflow-hidden rounded-[50%]"
      :style="{
        left: `${eye.left}%`,
        top: `${eye.top}%`,
        width: '9.6%',
        height: '7.4%',
        transform: 'translate(-50%, -50%)',
        background:
          'radial-gradient(ellipse at 50% 38%, #a9c860 0%, #7da848 48%, #5d8a38 80%, #476a2b 100%)',
        boxShadow: 'inset 0 0 3px rgba(20, 35, 10, 0.55), inset 0 -2px 3px rgba(20, 35, 10, 0.35)'
      }"
    >
      <div
        class="archie-pupil absolute left-1/2 top-1/2 rounded-[50%] bg-[#0a0f08]"
        :style="{
          width: '44%',
          height: '78%',
          transform: `translate(calc(-50% + ${pupilX}%), calc(-50% + ${pupilY}%))`
        }"
      />
      <!-- Static light reflections (they stay put while the pupil moves) -->
      <span class="absolute rounded-full bg-white/90" style="left: 27%; top: 24%; width: 17%; height: 13%" />
      <span class="absolute rounded-full bg-white/70" style="left: 55%; top: 30%; width: 11%; height: 9%" />
    </div>
  </div>
</template>

<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    /** Horizontal gaze direction, -1 (left) to 1 (right). */
    gazeX?: number
    /** Vertical gaze direction, -1 (up) to 1 (down). */
    gazeY?: number
  }>(),
  { gazeX: 0, gazeY: 0 }
)

const eyes = [
  { id: 'left', left: 39.8, top: 36.6 },
  { id: 'right', left: 61.9, top: 36.3 }
]

function clamp(value: number) {
  return Math.min(1, Math.max(-1, value))
}

// Pupil travel is expressed as a percentage of the pupil's own size;
// the iris wrapper clips it at the eye's edge.
const pupilX = computed(() => clamp(props.gazeX) * 62)
const pupilY = computed(() => clamp(props.gazeY) * 40)
</script>

<style scoped>
.archie-pupil {
  transition: transform 180ms cubic-bezier(0.22, 1, 0.36, 1);
}

@media (prefers-reduced-motion: reduce) {
  .archie-pupil {
    transition: none;
  }
}
</style>
