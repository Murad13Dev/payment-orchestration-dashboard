<template>
  <div class="kpi" :class="`tone-${data.tone}`">
    <div class="kpi-top">
      <span class="kpi-icon"><i :class="['pi', data.icon]" /></span>
      <span v-if="data.showTrend && data.trend" class="kpi-trend" :class="`trend-${data.trend}`">
        <i :class="['pi', data.trend === 'up' ? 'pi-arrow-up-right' : data.trend === 'down' ? 'pi-arrow-down-right' : 'pi-exclamation-triangle']" />
        <span v-if="data.change">{{ data.change }}</span>
      </span>
    </div>

    <p class="kpi-value">{{ data.value }}</p>
    <p class="kpi-label">{{ data.label }}</p>

    <div class="kpi-foot">
      <svg v-if="spark" class="kpi-spark" viewBox="0 0 100 28" preserveAspectRatio="none">
        <polyline :points="spark" fill="none" :stroke="strokeColor" stroke-width="2"
                  stroke-linejoin="round" stroke-linecap="round" />
      </svg>
      <span v-if="data.changeLabel" class="kpi-change-label">{{ data.changeLabel }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { KpiData } from '@/views/dashboard/widgetData'

const props = defineProps<{ data: KpiData }>()

const TONE: Record<string, string> = {
  blue: '#60a5fa', green: '#4ade80', red: '#f87171',
  amber: '#fbbf24', purple: '#a78bfa', teal: '#2dd4bf', slate: '#94a3b8',
}
const strokeColor = computed(() => TONE[props.data.tone] ?? '#60a5fa')

const spark = computed(() => {
  const v = props.data.spark
  if (!v || v.length < 2) return null
  const min = Math.min(...v), max = Math.max(...v)
  const span = max - min || 1
  return v.map((n, i) => {
    const x = (i / (v.length - 1)) * 100
    const y = 26 - ((n - min) / span) * 24
    return `${x.toFixed(1)},${y.toFixed(1)}`
  }).join(' ')
})
</script>

<style scoped>
.kpi { display: flex; flex-direction: column; height: 100%; min-width: 0; }
.kpi-top { display: flex; align-items: center; justify-content: space-between; }
.kpi-icon {
  width: 34px; height: 34px; border-radius: 10px; display: flex; align-items: center; justify-content: center;
  font-size: 15px; flex-shrink: 0;
}
.tone-blue   .kpi-icon { color: #60a5fa; background: rgba(96,165,250,0.12); }
.tone-green  .kpi-icon { color: #4ade80; background: rgba(74,222,128,0.12); }
.tone-red    .kpi-icon { color: #f87171; background: rgba(248,113,113,0.12); }
.tone-amber  .kpi-icon { color: #fbbf24; background: rgba(251,191,36,0.12); }
.tone-purple .kpi-icon { color: #a78bfa; background: rgba(167,139,250,0.12); }
.tone-teal   .kpi-icon { color: #2dd4bf; background: rgba(45,212,191,0.12); }
.tone-slate  .kpi-icon { color: #94a3b8; background: rgba(148,163,184,0.12); }

.kpi-trend {
  display: inline-flex; align-items: center; gap: 4px;
  font-size: 11px; font-weight: 700; padding: 3px 8px; border-radius: 20px;
}
.kpi-trend i { font-size: 10px; }
.trend-up      { color: #4ade80; background: rgba(74,222,128,0.12); }
.trend-down    { color: #f87171; background: rgba(248,113,113,0.12); }
.trend-warning { color: #fbbf24; background: rgba(251,191,36,0.12); }

.kpi-value { font-size: clamp(22px, 2.4vw, 30px); font-weight: 800; color: #f1f5f9; letter-spacing: -0.04em; line-height: 1.05; margin-top: 14px; }
.kpi-label { font-size: 12px; font-weight: 600; color: #64748b; margin-top: 4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.kpi-foot { margin-top: auto; display: flex; align-items: flex-end; justify-content: space-between; gap: 10px; padding-top: 12px; }
.kpi-spark { width: 70px; height: 24px; flex-shrink: 0; opacity: 0.9; }
.kpi-change-label { font-size: 10px; color: #475569; text-align: right; line-height: 1.3; }
</style>
