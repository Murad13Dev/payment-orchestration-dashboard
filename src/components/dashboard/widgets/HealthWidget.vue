<template>
  <div class="health">
    <div class="health-summary">
      <div class="hs-pill hs-critical"><span class="hs-num">{{ data.critical }}</span><span class="hs-lbl">Critical</span></div>
      <div class="hs-pill hs-warning"><span class="hs-num">{{ data.warning }}</span><span class="hs-lbl">Warnings</span></div>
      <div class="hs-pill hs-healthy"><span class="hs-num">{{ data.healthy }}</span><span class="hs-lbl">Healthy</span></div>
    </div>

    <div class="health-list">
      <div v-for="(it, i) in sorted" :key="i" class="hl-row">
        <span class="hl-dot" :class="`dot-${it.level}`" />
        <span class="hl-label">{{ it.label }}</span>
        <i :class="['pi', it.level === 'critical' ? 'pi-times-circle' : it.level === 'warning' ? 'pi-exclamation-circle' : 'pi-check-circle', `ic-${it.level}`]" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { HealthData } from '@/views/dashboard/widgetData'

const props = defineProps<{ data: HealthData }>()
const order = { critical: 0, warning: 1, healthy: 2 }
const sorted = computed(() => [...props.data.items].sort((a, b) => order[a.level] - order[b.level]))
</script>

<style scoped>
.health { display: flex; flex-direction: column; gap: 14px; height: 100%; }
.health-summary { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
.hs-pill { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 10px; border-radius: 12px; border: 1px solid; }
.hs-num { font-size: 22px; font-weight: 800; letter-spacing: -0.03em; line-height: 1; }
.hs-lbl { font-size: 10px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; margin-top: 4px; }
.hs-critical { background: rgba(239,68,68,0.07); border-color: rgba(239,68,68,0.2); }
.hs-critical .hs-num, .hs-critical .hs-lbl { color: #f87171; }
.hs-warning { background: rgba(245,158,11,0.07); border-color: rgba(245,158,11,0.2); }
.hs-warning .hs-num, .hs-warning .hs-lbl { color: #fbbf24; }
.hs-healthy { background: rgba(34,197,94,0.07); border-color: rgba(34,197,94,0.2); }
.hs-healthy .hs-num, .hs-healthy .hs-lbl { color: #4ade80; }

.health-list { flex: 1; overflow: auto; display: flex; flex-direction: column; gap: 1px; scrollbar-width: thin; }
.health-list::-webkit-scrollbar { width: 6px; }
.health-list::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 3px; }
.hl-row { display: flex; align-items: center; gap: 10px; padding: 8px 4px; border-bottom: 1px solid rgba(255,255,255,0.04); }
.hl-dot { width: 7px; height: 7px; border-radius: 50%; flex-shrink: 0; }
.dot-critical { background: #f87171; box-shadow: 0 0 0 3px rgba(248,113,113,0.15); }
.dot-warning { background: #fbbf24; box-shadow: 0 0 0 3px rgba(251,191,36,0.15); }
.dot-healthy { background: #4ade80; box-shadow: 0 0 0 3px rgba(74,222,128,0.15); }
.hl-label { flex: 1; font-size: 12.5px; color: #cbd5e1; min-width: 0; }
.ic-critical { color: #f87171; } .ic-warning { color: #fbbf24; } .ic-healthy { color: #4ade80; }
.hl-row i { font-size: 13px; flex-shrink: 0; }
</style>
