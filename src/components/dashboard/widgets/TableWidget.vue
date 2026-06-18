<template>
  <div class="tbl-wrap">
    <table class="tbl">
      <thead>
        <tr>
          <th v-for="col in data.columns" :key="col.key" :class="{ right: col.align === 'right' }">{{ col.label }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(row, idx) in data.rows" :key="idx">
          <td v-for="col in data.columns" :key="col.key" :class="{ right: col.align === 'right' }">
            <span v-if="col.badge" class="badge" :class="`badge-${row.tone || toneFor(row[col.key])}`">{{ row[col.key] }}</span>
            <span v-else class="cell" :class="{ strong: col.key === data.columns[0].key }">{{ row[col.key] }}</span>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script setup lang="ts">
import type { TableData } from '@/views/dashboard/widgetData'

defineProps<{ data: TableData }>()

function toneFor(v: any): string {
  const s = String(v).toUpperCase()
  if (['ACTIVE', 'ENABLED', 'SUCCESS', 'HEALTHY', 'LOW'].includes(s)) return 'success'
  if (['DISABLED', 'FAILED', 'AT RISK', 'BLOCKED', 'HIGH'].includes(s)) return 'danger'
  if (['INACTIVE', 'PENDING', 'DEGRADED', 'REVIEW', 'RESTRICTED', 'MEDIUM'].includes(s)) return 'warn'
  return 'neutral'
}
</script>

<style scoped>
.tbl-wrap { height: 100%; overflow: auto; margin: -4px -4px 0; padding: 0 4px; scrollbar-width: thin; }
.tbl-wrap::-webkit-scrollbar { width: 6px; height: 6px; }
.tbl-wrap::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 3px; }
.tbl { width: 100%; border-collapse: collapse; }
thead th {
  position: sticky; top: 0; z-index: 1; background: #0b1120;
  text-align: left; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em;
  color: #475569; padding: 6px 10px; white-space: nowrap;
}
thead th.right { text-align: right; }
tbody td { padding: 9px 10px; border-top: 1px solid rgba(255,255,255,0.05); font-size: 12.5px; white-space: nowrap; }
tbody td.right { text-align: right; }
tbody tr:hover td { background: rgba(255,255,255,0.02); }
.cell { color: #94a3b8; }
.cell.strong { color: #e2e8f0; font-weight: 600; }
.badge { font-size: 10px; font-weight: 700; padding: 3px 9px; border-radius: 20px; text-transform: uppercase; letter-spacing: 0.04em; }
.badge-success { background: rgba(74,222,128,0.14); color: #4ade80; }
.badge-danger  { background: rgba(248,113,113,0.14); color: #f87171; }
.badge-warn    { background: rgba(251,191,36,0.14); color: #fbbf24; }
.badge-neutral { background: rgba(148,163,184,0.14); color: #94a3b8; }
</style>
