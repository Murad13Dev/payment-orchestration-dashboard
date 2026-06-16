<template>
  <div class="donut-card">
    <div class="mb-5">
      <h3 class="chart-title">Payment Health</h3>
      <p class="chart-sub">Success, failure, refund and dispute ratio</p>
    </div>

    <!-- Donut + center label -->
    <div class="flex items-center gap-6">
      <div class="donut-wrap">
        <Chart type="doughnut" :data="chartData" :options="chartOptions" class="w-full h-full" />
        <div class="donut-center">
          <span class="donut-pct">88.9%</span>
          <span class="donut-lbl">Success</span>
        </div>
      </div>

      <!-- Breakdown -->
      <div class="flex-1 space-y-3">
        <div v-for="seg in segments" :key="seg.label" class="breakdown-row">
          <div class="flex items-center gap-2 flex-1 min-w-0">
            <span class="breakdown-dot" :style="{ background: seg.color }" />
            <span class="breakdown-label">{{ seg.label }}</span>
          </div>
          <div class="flex items-center gap-2">
            <div class="breakdown-bar-track">
              <div class="breakdown-bar-fill"
                   :style="{ width: seg.value + '%', background: seg.color }" />
            </div>
            <span class="breakdown-pct">{{ seg.value }}%</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import Chart from 'primevue/chart'
import { dashboardData } from '../dashboardData'

const segments = dashboardData.healthDonut

const chartData = computed(() => ({
  labels: segments.map(s => s.label),
  datasets: [{
    data:            segments.map(s => s.value),
    backgroundColor: segments.map(s => s.color),
    borderColor:     'rgba(255,255,255,0.04)',
    borderWidth:     3,
    hoverOffset:     8,
  }],
}))

const chartOptions = computed(() => ({
  responsive:          true,
  maintainAspectRatio: false,
  cutout:              '76%',
  plugins: {
    legend: { display: false },
    tooltip: {
      backgroundColor: 'rgba(10,15,30,0.95)',
      titleColor:      '#f1f5f9',
      bodyColor:       '#94a3b8',
      borderColor:     'rgba(255,255,255,0.1)',
      borderWidth:     1,
      padding:         10,
      callbacks: {
        label: (ctx: any) => `  ${ctx.label}: ${ctx.parsed}%`,
      },
    },
  },
}))
</script>

<style scoped>
.donut-card {
  background:    rgba(255,255,255,0.04);
  border:        1px solid rgba(255,255,255,0.08);
  border-radius: 18px;
  padding:       24px;
  height:        100%;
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
.donut-wrap {
  position:  relative;
  width:     148px;
  height:    148px;
  flex-shrink: 0;
}
.donut-center {
  position:        absolute;
  inset:           0;
  display:         flex;
  flex-direction:  column;
  align-items:     center;
  justify-content: center;
  pointer-events:  none;
}
.donut-pct {
  font-size:   20px;
  font-weight: 900;
  color:       #f1f5f9;
  letter-spacing: -0.04em;
  line-height: 1;
}
.donut-lbl {
  font-size:  10px;
  color:      #4ade80;
  font-weight:600;
  margin-top: 2px;
}
.breakdown-row {
  display:     flex;
  align-items: center;
  gap:         8px;
}
.breakdown-dot {
  width:        8px;
  height:       8px;
  border-radius:50%;
  flex-shrink:  0;
}
.breakdown-label {
  font-size:  12px;
  color:      #94a3b8;
  flex:       1;
  min-width:  0;
}
.breakdown-bar-track {
  width:         64px;
  height:        4px;
  border-radius: 4px;
  background:    rgba(255,255,255,0.06);
  overflow:      hidden;
}
.breakdown-bar-fill {
  height:        100%;
  border-radius: 4px;
  transition:    width 0.6s ease;
}
.breakdown-pct {
  font-size:  11px;
  font-weight:700;
  color:      #64748b;
  width:      36px;
  text-align: right;
}
</style>
