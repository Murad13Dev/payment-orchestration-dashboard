<template>
  <div v-if="events.length" class="tl">
    <div v-for="(e, i) in events" :key="i" class="tl-row">
      <div class="tl-rail">
        <span class="tl-dot" :class="dotTone(e.action)" />
      </div>
      <div class="tl-card">
        <div class="tl-head">
          <span class="pill" :class="pillTone(e.action)">
            <i :class="['pi', actionIcon(e.action)]" style="font-size:9px" /> {{ label(e.action) }}
          </span>
          <span class="tl-entity">{{ entityLabel(e.entityType) }}</span>
          <span class="tl-time">{{ fmtTime(e.createdAt) }}</span>
        </div>
        <p v-if="e.description" class="tl-desc">{{ e.description }}</p>
        <p class="tl-actor"><i class="pi pi-user" /> {{ e.actorEmail }}</p>
      </div>
    </div>
  </div>
  <EmptyState v-else icon="pi-history" title="No activity yet" message="Actions on this entity will appear here." />
</template>

<script setup lang="ts">
import EmptyState from './EmptyState.vue'

defineProps<{ events: any[] }>()

function label(a: string) { return a.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, c => c.toUpperCase()) }
function entityLabel(t: string) { return (t || '').replace(/_/g, ' ').toLowerCase() }

const PILL: Record<string, string> = {
  LOGIN: 'p-blue', LOGOUT: 'p-slate', CREATE: 'p-green', UPDATE: 'p-blue',
  STATUS_CHANGED: 'p-amber', SIGNING_KEY_REGENERATED: 'p-amber', FILTERS_UPDATED: 'p-purple', ADDITIONAL_FIELDS_UPDATED: 'p-purple',
}
function pillTone(a: string) { return PILL[a] ?? 'p-slate' }
function dotTone(a: string) { return (PILL[a] ?? 'p-slate').replace('p-', 'd-') }

const ICON: Record<string, string> = {
  LOGIN: 'pi-sign-in', LOGOUT: 'pi-sign-out', CREATE: 'pi-plus-circle', UPDATE: 'pi-pencil',
  STATUS_CHANGED: 'pi-sync', SIGNING_KEY_REGENERATED: 'pi-refresh', FILTERS_UPDATED: 'pi-filter', ADDITIONAL_FIELDS_UPDATED: 'pi-list',
}
function actionIcon(a: string) { return ICON[a] ?? 'pi-circle' }

function fmtTime(iso: string) {
  return new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}
</script>

<style scoped>
.tl { display: flex; flex-direction: column; }
.tl-row { display: flex; gap: 14px; }
.tl-rail { position: relative; width: 12px; flex-shrink: 0; display: flex; justify-content: center; }
.tl-rail::before { content: ''; position: absolute; top: 0; bottom: 0; width: 2px; background: rgba(255,255,255,0.08); }
.tl-row:first-child .tl-rail::before { top: 14px; }
.tl-row:last-child .tl-rail::before { bottom: calc(100% - 14px); }
.tl-dot { position: relative; z-index: 1; width: 11px; height: 11px; border-radius: 50%; margin-top: 8px; background: #64748b; }
.tl-dot.d-blue { background: #60a5fa; box-shadow: 0 0 0 3px rgba(96,165,250,0.18); }
.tl-dot.d-green { background: #4ade80; box-shadow: 0 0 0 3px rgba(74,222,128,0.18); }
.tl-dot.d-amber { background: #fbbf24; box-shadow: 0 0 0 3px rgba(251,191,36,0.18); }
.tl-dot.d-purple { background: #a78bfa; box-shadow: 0 0 0 3px rgba(167,139,250,0.18); }
.tl-dot.d-slate { background: #94a3b8; box-shadow: 0 0 0 3px rgba(148,163,184,0.15); }

.tl-card { flex: 1; min-width: 0; margin-bottom: 12px; padding: 11px 14px; border-radius: 12px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.07); }
.tl-head { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.tl-entity { font-size: 11.5px; color: #94a3b8; font-weight: 500; }
.tl-time { margin-left: auto; font-size: 11px; color: #475569; font-family: monospace; }
.tl-desc { font-size: 12.5px; color: #cbd5e1; margin-top: 6px; line-height: 1.4; }
.tl-actor { font-size: 11px; color: #64748b; margin-top: 6px; display: flex; align-items: center; gap: 5px; }
.tl-actor i { font-size: 10px; }
</style>
