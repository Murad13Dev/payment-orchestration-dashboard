<template>
  <div class="chart-w">
    <!-- Donut: chart + breakdown legend -->
    <div v-if="data.type === 'donut'" class="donut-layout">
      <div class="donut-wrap">
        <Chart type="doughnut" :data="chartData" :options="donutOptions" class="w-full h-full" />
        <div v-if="data.centerValue" class="donut-center">
          <span class="donut-val">{{ data.centerValue }}</span>
          <span class="donut-lbl">{{ data.centerLabel }}</span>
        </div>
      </div>
      <div class="donut-legend">
        <div v-for="seg in data.segments" :key="seg.label" class="legend-row">
          <span class="legend-dot" :style="{ background: seg.color }" />
          <span class="legend-label">{{ seg.label }}</span>
          <span class="legend-val">{{ seg.value }}{{ data.valueSuffix || '%' }}</span>
        </div>
      </div>
    </div>

    <!-- Line / Bar -->
    <template v-else>
      <div v-if="data.series && data.series.length > 1" class="series-legend">
        <span v-for="s in data.series" :key="s.label" class="legend-row inline">
          <span class="legend-dot" :style="{ background: s.color }" />{{ s.label }}
        </span>
      </div>
      <div class="canvas-wrap">
        <Chart :type="data.type === 'bar' ? 'bar' : 'line'" :data="chartData" :options="axisOptions" class="w-full h-full" />
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import Chart from 'primevue/chart'
import type { ChartData } from '@/views/dashboard/widgetData'

const props = defineProps<{ data: ChartData }>()

const chartData = computed(() => {
  const d = props.data
  if (d.type === 'donut') {
    const segs = d.segments ?? []
    return {
      labels: segs.map(s => s.label),
      datasets: [{ data: segs.map(s => s.value), backgroundColor: segs.map(s => s.color), borderColor: 'rgba(6,11,24,0.6)', borderWidth: 3, hoverOffset: 6 }],
    }
  }
  if (d.type === 'bar' && d.segments) {
    return {
      labels: d.segments.map(s => s.label),
      datasets: [{ data: d.segments.map(s => s.value), backgroundColor: d.segments.map(s => s.color), borderRadius: 6, maxBarThickness: 30 }],
    }
  }
  return {
    labels: d.labels ?? [],
    datasets: (d.series ?? []).map(s => ({
      label: s.label, data: s.data,
      borderColor: s.color,
      backgroundColor: d.type === 'bar' ? s.color : hexA(s.color, 0.12),
      fill: d.type === 'line', tension: 0.4, borderWidth: 2.5,
      pointRadius: 0, pointHoverRadius: 5, pointBackgroundColor: s.color,
      borderRadius: d.type === 'bar' ? 6 : undefined, maxBarThickness: 26,
    })),
  }
})

function hexA(hex: string, a: number) {
  const m = hex.replace('#', '')
  const r = parseInt(m.slice(0, 2), 16), g = parseInt(m.slice(2, 4), 16), b = parseInt(m.slice(4, 6), 16)
  return `rgba(${r},${g},${b},${a})`
}

const tooltip = {
  backgroundColor: 'rgba(10,15,30,0.95)', titleColor: '#f1f5f9', bodyColor: '#94a3b8',
  borderColor: 'rgba(255,255,255,0.1)', borderWidth: 1, padding: 10,
}

const donutOptions = computed(() => ({
  responsive: true, maintainAspectRatio: false, cutout: '70%',
  plugins: {
    legend: { display: false },
    tooltip: { ...tooltip, callbacks: { label: (ctx: any) => ` ${ctx.label}: ${ctx.parsed}${props.data.valueSuffix || '%'}` } },
  },
}))

const axisOptions = computed(() => {
  const suffix = props.data.valueSuffix || ''
  const prefix = props.data.valuePrefix || ''
  return {
    responsive: true, maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { display: false },
      tooltip: { ...tooltip, callbacks: { label: (ctx: any) => ` ${ctx.dataset.label}: ${prefix}${ctx.parsed.y}${suffix}` } },
    },
    scales: {
      x: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#475569', font: { size: 10 }, maxRotation: 0, autoSkip: true, maxTicksLimit: 8 }, border: { display: false } },
      y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#475569', font: { size: 10 }, callback: (v: any) => `${prefix}${v}${suffix}` }, border: { display: false }, beginAtZero: props.data.type === 'bar' },
    },
  }
})
</script>

<style scoped>
.chart-w { height: 100%; display: flex; flex-direction: column; min-height: 0; }
.canvas-wrap { flex: 1; position: relative; min-height: 120px; }

/* Donut */
.donut-layout { display: flex; align-items: center; gap: 20px; height: 100%; flex-wrap: wrap; }
.donut-wrap { position: relative; width: 150px; height: 150px; flex-shrink: 0; }
.donut-center { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; pointer-events: none; }
.donut-val { font-size: 22px; font-weight: 800; color: #f1f5f9; letter-spacing: -0.03em; line-height: 1; }
.donut-lbl { font-size: 10px; color: #64748b; margin-top: 2px; }
.donut-legend { flex: 1; min-width: 130px; display: flex; flex-direction: column; gap: 9px; }

.series-legend { display: flex; flex-wrap: wrap; gap: 14px; margin-bottom: 10px; }
.legend-row { display: flex; align-items: center; gap: 8px; }
.legend-row.inline { font-size: 11px; color: #94a3b8; font-weight: 500; }
.legend-dot { width: 9px; height: 9px; border-radius: 3px; flex-shrink: 0; }
.legend-label { flex: 1; font-size: 12px; color: #94a3b8; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.legend-val { font-size: 12px; font-weight: 700; color: #cbd5e1; }
</style>
