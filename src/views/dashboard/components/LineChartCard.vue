<template>
  <div class="chart-card">
    <!-- Header -->
    <div class="flex items-start justify-between mb-5">
      <div>
        <h3 class="chart-title">Volume &amp; Revenue</h3>
        <p class="chart-sub">TPV, provider cost and platform margin trend</p>
      </div>
      <span class="period-pill">Monthly</span>
    </div>

    <!-- Legend -->
    <div class="flex items-center gap-5 mb-4">
      <span v-for="s in series" :key="s.label" class="legend-item">
        <span class="legend-dot" :style="{ background: s.color }" />
        {{ s.label }}
      </span>
    </div>

    <!-- Chart -->
    <div style="height:272px;position:relative">
      <Chart type="line" :data="chartData" :options="chartOptions" class="w-full h-full" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import Chart from 'primevue/chart'
import { dashboardData } from '../dashboardData'

const d = dashboardData.volumeChart

const series = [
  { label: 'Total Processed Volume', color: '#3b82f6' },
  { label: 'Provider Cost',          color: '#f87171' },
  { label: 'Platform Margin',        color: '#4ade80' },
]

const chartData = computed(() => ({
  labels: d.labels,
  datasets: [
    {
      label:           'Total Processed Volume',
      data:            d.tpv,
      borderColor:     '#3b82f6',
      backgroundColor: 'rgba(59,130,246,0.08)',
      fill:            true,
      tension:         0.4,
      borderWidth:     2.5,
      pointRadius:     3,
      pointHoverRadius:6,
      pointBackgroundColor: '#3b82f6',
      yAxisID:         'y',
    },
    {
      label:           'Provider Cost',
      data:            d.cost,
      borderColor:     '#f87171',
      backgroundColor: 'transparent',
      fill:            false,
      tension:         0.4,
      borderWidth:     2,
      pointRadius:     3,
      pointHoverRadius:6,
      pointBackgroundColor: '#f87171',
      borderDash:      [5, 4],
      yAxisID:         'y',
    },
    {
      label:           'Platform Margin',
      data:            d.margin,
      borderColor:     '#4ade80',
      backgroundColor: 'transparent',
      fill:            false,
      tension:         0.4,
      borderWidth:     2,
      pointRadius:     3,
      pointHoverRadius:6,
      pointBackgroundColor: '#4ade80',
      yAxisID:         'y1',
    },
  ],
}))

const chartOptions = computed(() => ({
  responsive:          true,
  maintainAspectRatio: false,
  interaction: { mode: 'index', intersect: false },
  plugins: {
    legend: { display: false },
    tooltip: {
      backgroundColor: 'rgba(10,15,30,0.95)',
      titleColor:      '#f1f5f9',
      bodyColor:       '#94a3b8',
      borderColor:     'rgba(255,255,255,0.1)',
      borderWidth:     1,
      padding:         12,
      callbacks: {
        label: (ctx: any) => {
          const v = ctx.parsed.y
          if (ctx.datasetIndex === 2) return `  ${ctx.dataset.label}: $${(v * 1000).toFixed(0)}K`
          return `  ${ctx.dataset.label}: $${v}M`
        },
      },
    },
  },
  scales: {
    x: {
      grid:  { color: 'rgba(255,255,255,0.05)', drawBorder: false },
      ticks: { color: '#475569', font: { size: 10 } },
      border:{ display: false },
    },
    y: {
      position: 'left',
      grid:  { color: 'rgba(255,255,255,0.05)', drawBorder: false },
      ticks: { color: '#475569', font: { size: 10 }, callback: (v: any) => `$${v}M` },
      border:{ display: false },
    },
    y1: {
      position: 'right',
      grid:  { drawOnChartArea: false },
      ticks: { color: '#4ade80', font: { size: 10 }, callback: (v: any) => `$${(v * 1000).toFixed(0)}K` },
      border:{ display: false },
    },
  },
}))
</script>

<style scoped>
.chart-card {
  background:    rgba(255,255,255,0.04);
  border:        1px solid rgba(255,255,255,0.08);
  border-radius: 18px;
  padding:       24px;
}
.chart-title {
  font-size:   15px;
  font-weight: 700;
  color:       #f1f5f9;
  letter-spacing: -0.02em;
}
.chart-sub {
  font-size:  11px;
  color:      #475569;
  margin-top: 3px;
}
.period-pill {
  font-size:    10px;
  font-weight:  700;
  color:        #60a5fa;
  background:   rgba(59,130,246,0.15);
  border:       1px solid rgba(59,130,246,0.25);
  padding:      4px 12px;
  border-radius:20px;
  flex-shrink:  0;
}
.legend-item {
  display:     flex;
  align-items: center;
  gap:         6px;
  font-size:   10px;
  color:       #64748b;
  font-weight: 500;
}
.legend-dot {
  width:         8px;
  height:        8px;
  border-radius: 50%;
  flex-shrink:   0;
}
</style>
