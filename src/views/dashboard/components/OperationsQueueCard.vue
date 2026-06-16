<template>
  <div class="ops-card">
    <div class="flex items-center justify-between mb-5">
      <div>
        <h3 class="card-title">Operations Queue</h3>
        <p class="card-sub">Items requiring manual action</p>
      </div>
      <span class="total-badge">{{ total }} open</span>
    </div>

    <!-- Items -->
    <div class="space-y-4">
      <div v-for="item in items" :key="item.label" class="ops-item">
        <div class="flex items-center justify-between mb-1.5">
          <span class="item-label">{{ item.label }}</span>
          <span class="item-count" :style="{ color: item.color }">{{ item.count }}</span>
        </div>
        <div class="bar-track">
          <div class="bar-fill"
               :style="{ width: (item.count / item.max * 100) + '%', background: item.color }" />
        </div>
      </div>
    </div>

    <!-- Footer -->
    <div class="ops-footer">
      <div class="footer-stat">
        <span class="footer-val">{{ total }}</span>
        <span class="footer-lbl">Total open</span>
      </div>
      <div class="footer-divider" />
      <div class="footer-stat">
        <span class="footer-val" style="color:#f87171">{{ urgentCount }}</span>
        <span class="footer-lbl">Urgent</span>
      </div>
      <div class="footer-divider" />
      <div class="footer-stat">
        <span class="footer-val" style="color:#4ade80">~2h</span>
        <span class="footer-lbl">Avg. resolve</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { dashboardData } from '../dashboardData'

const { total, items } = dashboardData.opsQueue

const urgentCount = computed(() =>
  items.filter(i => i.color === '#ef4444').reduce((s, i) => s + i.count, 0)
)
</script>

<style scoped>
.ops-card {
  background:    rgba(255,255,255,0.04);
  border:        1px solid rgba(255,255,255,0.08);
  border-radius: 18px;
  padding:       22px;
}
.card-title {
  font-size:   14px;
  font-weight: 700;
  color:       #f1f5f9;
  letter-spacing: -0.02em;
}
.card-sub {
  font-size:  11px;
  color:      #475569;
  margin-top: 2px;
}
.total-badge {
  font-size:    11px;
  font-weight:  800;
  background:   rgba(239,68,68,0.15);
  color:        #f87171;
  padding:      4px 10px;
  border-radius:20px;
  border:       1px solid rgba(239,68,68,0.2);
}
.ops-item {}
.item-label {
  font-size:  12px;
  color:      #94a3b8;
}
.item-count {
  font-size:  13px;
  font-weight:800;
  font-variant-numeric: tabular-nums;
}
.bar-track {
  height:       5px;
  border-radius:4px;
  background:   rgba(255,255,255,0.06);
  overflow:     hidden;
}
.bar-fill {
  height:       100%;
  border-radius:4px;
  transition:   width 0.8s cubic-bezier(0.4,0,0.2,1);
  opacity:      0.85;
}
.ops-footer {
  display:       flex;
  align-items:   center;
  gap:           16px;
  margin-top:    20px;
  padding-top:   16px;
  border-top:    1px solid rgba(255,255,255,0.06);
}
.footer-stat {
  display:        flex;
  flex-direction: column;
  align-items:    center;
  flex:           1;
}
.footer-val {
  font-size:   16px;
  font-weight: 800;
  color:       #f1f5f9;
  letter-spacing: -0.03em;
}
.footer-lbl {
  font-size:  10px;
  color:      #475569;
  margin-top: 2px;
}
.footer-divider {
  width:      1px;
  height:     28px;
  background: rgba(255,255,255,0.06);
}
</style>
