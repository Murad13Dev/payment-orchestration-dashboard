<template>
  <div class="alerts">
    <RouterLink
      v-for="(a, i) in data.items"
      :key="i"
      :to="a.link || ''"
      class="alert"
      :class="[`sev-${a.severity.toLowerCase()}`, { 'no-link': !a.link }]"
    >
      <span class="alert-bar" />
      <i :class="['pi', icon(a.severity), 'alert-icon']" />
      <div class="alert-body">
        <p class="alert-title">{{ a.title }}</p>
        <p v-if="a.reason" class="alert-reason">{{ a.reason }}</p>
        <span v-if="a.entity" class="alert-entity">{{ a.entity }}</span>
      </div>
      <span class="alert-sev">{{ a.severity }}</span>
    </RouterLink>
  </div>
</template>

<script setup lang="ts">
import type { AlertData } from '@/views/dashboard/widgetData'

defineProps<{ data: AlertData }>()

function icon(sev: string) {
  return sev === 'HIGH' ? 'pi-times-circle' : sev === 'MEDIUM' ? 'pi-exclamation-circle' : 'pi-info-circle'
}
</script>

<style scoped>
.alerts { display: flex; flex-direction: column; gap: 8px; height: 100%; overflow: auto; scrollbar-width: thin; }
.alerts::-webkit-scrollbar { width: 6px; }
.alerts::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 3px; }
.alert {
  position: relative; display: flex; align-items: flex-start; gap: 11px;
  padding: 12px 14px 12px 16px; border-radius: 12px; border: 1px solid; text-decoration: none;
  transition: transform 0.12s, background 0.12s; overflow: hidden;
}
.alert:not(.no-link):hover { transform: translateX(2px); }
.alert-bar { position: absolute; left: 0; top: 0; bottom: 0; width: 3px; }
.sev-high   { background: rgba(239,68,68,0.07);  border-color: rgba(239,68,68,0.2); }
.sev-high   .alert-bar { background: #ef4444; }
.sev-medium { background: rgba(245,158,11,0.07); border-color: rgba(245,158,11,0.2); }
.sev-medium .alert-bar { background: #f59e0b; }
.sev-low    { background: rgba(100,116,139,0.07);border-color: rgba(100,116,139,0.2); }
.sev-low    .alert-bar { background: #64748b; }
.alert-icon { font-size: 15px; margin-top: 1px; flex-shrink: 0; }
.sev-high   .alert-icon { color: #f87171; }
.sev-medium .alert-icon { color: #fbbf24; }
.sev-low    .alert-icon { color: #94a3b8; }
.alert-body { flex: 1; min-width: 0; }
.alert-title { font-size: 13px; font-weight: 600; color: #e2e8f0; line-height: 1.35; }
.alert-reason { font-size: 11.5px; color: #64748b; margin-top: 3px; line-height: 1.4; }
.alert-entity { font-size: 10px; color: #475569; margin-top: 4px; display: inline-block; font-weight: 600; }
.alert-sev { font-size: 9px; font-weight: 800; letter-spacing: 0.06em; flex-shrink: 0; align-self: flex-start; }
.sev-high   .alert-sev { color: #f87171; }
.sev-medium .alert-sev { color: #fbbf24; }
.sev-low    .alert-sev { color: #94a3b8; }
</style>
