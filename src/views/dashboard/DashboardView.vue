<template>
  <div class="dash-root">
    <!-- Page header -->
    <div class="dash-header">
      <div>
        <h1 class="dash-title">Payment Analytics</h1>
        <p class="dash-sub">Real-time overview · June 2026</p>
      </div>
      <div class="header-pills">
        <span class="pill pill-live">
          <span class="live-dot" />
          Live
        </span>
        <span class="pill pill-period">Last 12 months</span>
      </div>
    </div>

    <!-- KPI row -->
    <div class="kpi-grid">
      <MetricCard
        v-for="kpi in dashboardData.kpis"
        :key="kpi.id"
        :label="kpi.label"
        :value="kpi.value"
        :change="kpi.change"
        :change-label="kpi.changeLabel"
        :trend="kpi.trend"
        :icon="kpi.icon"
        :color="kpi.color"
      />
    </div>

    <!-- Charts row: 2/3 line + 1/3 donut -->
    <div class="charts-row">
      <div class="chart-main">
        <LineChartCard />
      </div>
      <div class="chart-side">
        <DonutChartCard />
      </div>
    </div>

    <!-- Bottom row: merchants + providers + ops queue -->
    <div class="bottom-row">
      <CompactTableCard
        title="Top Merchants"
        subtitle="By processed volume this month"
        :rows="merchantRows"
      />
      <CompactTableCard
        title="Provider Health"
        subtitle="Approval rate · last 7 days"
        :rows="providerRows"
      />
      <OperationsQueueCard />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { dashboardData }     from './dashboardData'
import MetricCard            from './components/MetricCard.vue'
import LineChartCard         from './components/LineChartCard.vue'
import DonutChartCard        from './components/DonutChartCard.vue'
import CompactTableCard      from './components/CompactTableCard.vue'
import OperationsQueueCard   from './components/OperationsQueueCard.vue'

const merchantRows = computed(() =>
  dashboardData.topMerchants.map(m => ({ name: m.name, value: m.volume, badge: m.risk }))
)

const providerRows = computed(() =>
  dashboardData.providerHealth.map(p => ({ name: p.name, value: p.rate, badge: p.status }))
)
</script>

<style scoped>
.dash-root {
  min-height:     100%;
  background:     transparent;
  padding:        4px 0 32px;
  display:        flex;
  flex-direction: column;
  gap:            20px;
}

/* ── Header ── */
.dash-header {
  display:         flex;
  align-items:     center;
  justify-content: space-between;
  flex-wrap:       wrap;
  gap:             12px;
}
.dash-title {
  font-size:      26px;
  font-weight:    900;
  color:          #f1f5f9;
  letter-spacing: -0.04em;
  line-height:    1;
}
.dash-sub {
  font-size:  12px;
  color:      #475569;
  margin-top: 4px;
}
.header-pills {
  display:     flex;
  align-items: center;
  gap:         10px;
}
.pill {
  font-size:    11px;
  font-weight:  700;
  padding:      5px 14px;
  border-radius:20px;
  display:      flex;
  align-items:  center;
  gap:          6px;
}
.pill-live {
  background: rgba(34,197,94,0.12);
  border:     1px solid rgba(34,197,94,0.2);
  color:      #4ade80;
}
.live-dot {
  width:        7px;
  height:       7px;
  border-radius:50%;
  background:   #4ade80;
  animation:    pulse 2s ease-in-out infinite;
}
@keyframes pulse {
  0%, 100% { opacity:1;   transform:scale(1); }
  50%       { opacity:0.4; transform:scale(0.8); }
}
.pill-period {
  background: rgba(255,255,255,0.05);
  border:     1px solid rgba(255,255,255,0.08);
  color:      #64748b;
}

/* ── KPI grid: 5 equal columns ── */
.kpi-grid {
  display:               grid;
  grid-template-columns: repeat(5, 1fr);
  gap:                   14px;
}

/* ── Charts row: 2/3 + 1/3 ── */
.charts-row {
  display:               grid;
  grid-template-columns: 2fr 1fr;
  gap:                   14px;
  align-items:           stretch;
}
.chart-main,
.chart-side { min-width: 0; }

/* ── Bottom row: 3 equal columns ── */
.bottom-row {
  display:               grid;
  grid-template-columns: repeat(3, 1fr);
  gap:                   14px;
}

/* ── Responsive ── */
@media (max-width: 1280px) {
  .kpi-grid { grid-template-columns: repeat(3, 1fr); }
}
@media (max-width: 960px) {
  .charts-row { grid-template-columns: 1fr; }
  .bottom-row { grid-template-columns: 1fr 1fr; }
}
@media (max-width: 640px) {
  .dash-root  { padding: 14px 14px 32px; }
  .kpi-grid   { grid-template-columns: 1fr 1fr; }
  .bottom-row { grid-template-columns: 1fr; }
}
</style>
