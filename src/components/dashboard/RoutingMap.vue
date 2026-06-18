<template>
  <div class="routing">
    <!-- Shop origin node -->
    <div class="rm-origin">
      <span class="rm-origin-ic"><i class="pi pi-shopping-bag" /></span>
      <div class="min-w-0">
        <p class="rm-origin-name">{{ shopName }}</p>
        <p class="rm-origin-sub">{{ activeCount }} active · {{ connectors.length }} total route(s)</p>
      </div>
    </div>

    <!-- Routes -->
    <div v-if="connectors.length" class="rm-routes">
      <div v-for="c in sorted" :key="c.id" class="rm-route" :class="{ off: c.status !== 'ACTIVE' }">
        <div class="rm-node rm-connector">
          <span class="rm-dot" :class="c.status === 'ACTIVE' ? 'on' : 'down'" />
          <div class="min-w-0">
            <p class="rm-title">{{ c.name }}</p>
            <p class="rm-meta">{{ c.paymentMethod || 'Any method' }} · P{{ c.priority }} · W{{ c.weight }}</p>
          </div>
        </div>

        <i class="pi pi-arrow-right rm-arrow" />

        <div class="rm-node rm-terminal">
          <i class="pi pi-tablet rm-node-ic" />
          <div class="min-w-0">
            <p class="rm-title">{{ c.pspTerminalName }}</p>
            <p class="rm-meta">Terminal{{ c.terminalCurrency ? ' · ' + c.terminalCurrency : '' }}</p>
          </div>
        </div>

        <i class="pi pi-arrow-right rm-arrow" />

        <div class="rm-node rm-provider">
          <i class="pi pi-server rm-node-ic" />
          <div class="min-w-0">
            <p class="rm-title">{{ c.providerName }}</p>
            <p class="rm-meta">Provider</p>
          </div>
        </div>

        <span class="pill rm-status" :class="c.status === 'ACTIVE' ? 'p-green' : 'p-red'">{{ c.status }}</span>
      </div>
    </div>

    <EmptyState v-else icon="pi-link" title="No payment routes"
                message="This shop has no connectors yet — payments can't be routed. Add a connector to link it to a PSP terminal." />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import EmptyState from '@/components/ui/EmptyState.vue'

const props = defineProps<{ shopName: string; connectors: any[] }>()

const sorted = computed(() => [...props.connectors].sort((a, b) => (a.priority ?? 99) - (b.priority ?? 99)))
const activeCount = computed(() => props.connectors.filter(c => c.status === 'ACTIVE').length)
</script>

<style scoped>
.routing { display: flex; flex-direction: column; }

.rm-origin { display: inline-flex; align-items: center; gap: 12px; padding: 12px 16px 12px 12px; border-radius: 14px; background: rgba(99,102,241,0.08); border: 1px solid rgba(99,102,241,0.22); align-self: flex-start; }
.rm-origin-ic { width: 40px; height: 40px; border-radius: 11px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; font-size: 17px; color: #fff; background: linear-gradient(135deg, #3b82f6, #6366f1); }
.rm-origin-name { font-size: 14px; font-weight: 700; color: #f1f5f9; }
.rm-origin-sub { font-size: 11px; color: #64748b; margin-top: 2px; }

.rm-routes { position: relative; margin-top: 6px; padding-left: 28px; }
.rm-routes::before { content: ''; position: absolute; left: 27px; top: -6px; bottom: 22px; width: 2px; background: rgba(255,255,255,0.1); }

.rm-route { position: relative; display: flex; align-items: center; gap: 10px; flex-wrap: wrap; padding: 12px 14px; margin-top: 12px; border-radius: 13px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08); transition: border-color 0.15s; }
.rm-route:hover { border-color: rgba(255,255,255,0.16); }
.rm-route::before { content: ''; position: absolute; left: -28px; top: 50%; width: 28px; height: 2px; background: rgba(255,255,255,0.1); }
.rm-route.off { opacity: 0.6; }

.rm-node { display: flex; align-items: center; gap: 9px; min-width: 0; }
.rm-node-ic { width: 30px; height: 30px; border-radius: 9px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; font-size: 13px; }
.rm-terminal .rm-node-ic { color: #2dd4bf; background: rgba(45,212,191,0.12); }
.rm-provider .rm-node-ic { color: #a78bfa; background: rgba(167,139,250,0.12); }
.rm-dot { width: 9px; height: 9px; border-radius: 50%; flex-shrink: 0; }
.rm-dot.on { background: #4ade80; box-shadow: 0 0 0 4px rgba(74,222,128,0.15); }
.rm-dot.down { background: #f87171; box-shadow: 0 0 0 4px rgba(248,113,113,0.15); }
.rm-connector { min-width: 150px; }

.rm-title { font-size: 13px; font-weight: 600; color: #e2e8f0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.rm-meta { font-size: 10.5px; color: #64748b; white-space: nowrap; }
.rm-arrow { font-size: 11px; color: #475569; flex-shrink: 0; }
.rm-status { margin-left: auto; flex-shrink: 0; }

@media (max-width: 720px) {
  .rm-arrow { display: none; }
  .rm-route { gap: 8px; }
  .rm-status { margin-left: 0; }
}
</style>
