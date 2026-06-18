<template>
  <div class="ring" :style="{ width: size + 'px', height: size + 'px' }">
    <svg :width="size" :height="size" :viewBox="`0 0 ${size} ${size}`">
      <circle :cx="c" :cy="c" :r="r" fill="none" :stroke-width="stroke" stroke="rgba(255,255,255,0.08)" />
      <circle
        :cx="c" :cy="c" :r="r" fill="none" :stroke-width="stroke" stroke-linecap="round"
        :stroke="color"
        :stroke-dasharray="circ"
        :stroke-dashoffset="offset"
        :transform="`rotate(-90 ${c} ${c})`"
        class="ring-progress"
      />
    </svg>
    <div class="ring-center">
      <span class="ring-value" :style="{ color }">{{ Math.round(value) }}<small>%</small></span>
      <span v-if="label" class="ring-label">{{ label }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{ value: number; size?: number; stroke?: number; label?: string }>(), {
  size: 120, stroke: 10,
})

const c = computed(() => props.size / 2)
const r = computed(() => props.size / 2 - props.stroke / 2 - 2)
const circ = computed(() => 2 * Math.PI * r.value)
const offset = computed(() => circ.value * (1 - Math.max(0, Math.min(100, props.value)) / 100))
const color = computed(() => (props.value >= 90 ? '#4ade80' : props.value >= 60 ? '#fbbf24' : '#f87171'))
</script>

<style scoped>
.ring { position: relative; flex-shrink: 0; }
.ring-progress { transition: stroke-dashoffset 0.8s cubic-bezier(0.4, 0, 0.2, 1); }
.ring-center { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; }
.ring-value { font-size: 26px; font-weight: 800; letter-spacing: -0.04em; line-height: 1; }
.ring-value small { font-size: 13px; font-weight: 700; opacity: 0.7; }
.ring-label { font-size: 10px; font-weight: 600; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em; margin-top: 4px; }
</style>
