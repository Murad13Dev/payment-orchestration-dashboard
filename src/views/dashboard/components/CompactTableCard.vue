<template>
  <div class="table-card">
    <div class="flex items-center justify-between mb-4">
      <div>
        <h3 class="card-title">{{ title }}</h3>
        <p class="card-sub">{{ subtitle }}</p>
      </div>
      <slot name="action" />
    </div>

    <div class="table-rows">
      <div v-for="(row, i) in rows" :key="i" class="table-row">
        <!-- Rank -->
        <span class="rank">{{ i + 1 }}</span>

        <!-- Name -->
        <span class="row-name">{{ row.name }}</span>

        <!-- Middle value -->
        <span class="row-value">{{ row.value }}</span>

        <!-- Badge -->
        <span :class="['status-badge', badgeCls(row.badge)]">
          {{ row.badge }}
        </span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  title:    string
  subtitle: string
  rows: { name: string; value: string; badge: string }[]
}>()

function badgeCls(badge: string) {
  const b = badge.toLowerCase()
  if (b === 'low' || b === 'active')    return 'badge-success'
  if (b === 'medium' || b === 'degraded') return 'badge-warning'
  if (b === 'high')                     return 'badge-danger'
  return 'badge-neutral'
}
</script>

<style scoped>
.table-card {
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
.table-rows {
  display:        flex;
  flex-direction: column;
  gap:            2px;
}
.table-row {
  display:     flex;
  align-items: center;
  gap:         10px;
  padding:     10px 10px;
  border-radius: 10px;
  transition:  background 0.15s;
}
.table-row:hover {
  background: rgba(255,255,255,0.04);
}
.rank {
  font-size:  11px;
  font-weight:700;
  color:      #334155;
  width:      16px;
  flex-shrink:0;
  text-align: center;
}
.row-name {
  font-size:  13px;
  font-weight:600;
  color:      #cbd5e1;
  flex:       1;
  min-width:  0;
  white-space:nowrap;
  overflow:   hidden;
  text-overflow: ellipsis;
}
.row-value {
  font-size:  12px;
  font-weight:700;
  color:      #94a3b8;
  flex-shrink:0;
}
.status-badge {
  font-size:    9px;
  font-weight:  800;
  padding:      3px 8px;
  border-radius:20px;
  text-transform:uppercase;
  letter-spacing:0.06em;
  flex-shrink:  0;
}
.badge-success {
  background: rgba(34,197,94,0.15);
  color:      #4ade80;
}
.badge-warning {
  background: rgba(245,158,11,0.15);
  color:      #fbbf24;
}
.badge-danger {
  background: rgba(239,68,68,0.15);
  color:      #f87171;
}
.badge-neutral {
  background: rgba(100,116,139,0.15);
  color:      #94a3b8;
}
</style>
