<template>
  <div class="widget" :class="{ 'is-customizing': customize, 'is-collapsed': instance.collapsed }">
    <!-- ── Header ──────────────────────────────────────────────────────── -->
    <div class="w-head">
      <span v-if="customize && draggable" class="w-drag" title="Drag to move"><i class="pi pi-bars" /></span>

      <span class="w-titles">
        <span class="w-title">{{ def?.title || instance.widgetKey }}</span>
        <span v-if="def?.subtitle && showSubtitle" class="w-sub">{{ def.subtitle }}</span>
      </span>

      <span v-if="def?.mode === 'demo'" class="w-demo" v-tooltip.top="'Simulated analytics — no real transactions yet'">DEMO</span>

      <span class="w-spacer" />

      <!-- Always-available controls -->
      <button v-if="def?.description" class="w-btn" v-tooltip.top="def.description"><i class="pi pi-question-circle" /></button>
      <RouterLink v-if="def?.detailLink && !customize" :to="def.detailLink" class="w-btn" v-tooltip.top="'Open detail'"><i class="pi pi-external-link" /></RouterLink>
      <button class="w-btn" v-tooltip.top="instance.collapsed ? 'Expand' : 'Collapse'" @click="store.toggleCollapse(instance.i)">
        <i :class="['pi', instance.collapsed ? 'pi-chevron-down' : 'pi-chevron-up']" />
      </button>

      <!-- Customize-only controls -->
      <template v-if="customize">
        <button v-if="def?.settings?.length" class="w-btn" v-tooltip.top="'Settings'" @click="$emit('settings', instance)"><i class="pi pi-cog" /></button>
        <button class="w-btn w-btn-danger" v-tooltip.top="'Remove'" @click="store.removeWidget(instance.i)"><i class="pi pi-times" /></button>
      </template>
    </div>

    <!-- ── Body ────────────────────────────────────────────────────────── -->
    <div v-show="!instance.collapsed" class="w-body w-no-drag">
      <!-- Loading -->
      <div v-if="loading" class="w-skeleton" />

      <!-- Empty -->
      <div v-else-if="resolved.empty" class="w-empty">
        <i class="pi pi-inbox" />
        <span>No data yet</span>
      </div>

      <!-- Content -->
      <component v-else :is="rendererComponent" :data="resolved.payload" :def="def" :settings="instance.settings" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useDashboardStore, type WidgetInstance } from '@/stores/dashboard'
import { getWidget } from '@/views/dashboard/widgetCatalog'
import { resolveWidget } from '@/views/dashboard/widgetData'
import KpiWidget          from './widgets/KpiWidget.vue'
import ChartWidget        from './widgets/ChartWidget.vue'
import TableWidget        from './widgets/TableWidget.vue'
import AlertListWidget    from './widgets/AlertListWidget.vue'
import HealthWidget       from './widgets/HealthWidget.vue'
import QuickActionsWidget from './widgets/QuickActionsWidget.vue'

const props = withDefaults(
  defineProps<{ instance: WidgetInstance; customize: boolean; draggable?: boolean }>(),
  { draggable: true },
)
defineEmits<{ settings: [instance: WidgetInstance] }>()

const store = useDashboardStore()
const def = computed(() => getWidget(props.instance.widgetKey))

const RENDERERS: Record<string, any> = {
  kpi: KpiWidget, chart: ChartWidget, table: TableWidget,
  alerts: AlertListWidget, health: HealthWidget, quickActions: QuickActionsWidget,
}
const rendererComponent = computed(() => RENDERERS[def.value?.renderer ?? 'kpi'])

const showSubtitle = computed(() => props.instance.settings?.showSubtitle !== false)

// Real widgets show a skeleton until the summary lands; demo widgets are instant.
const loading = computed(() => def.value?.mode === 'real' && store.summaryLoading && !store.summary)

const resolved = computed(() =>
  resolveWidget(def.value!, props.instance.settings ?? {}, {
    summary: store.summary,
    currency: 'USD',
    dateRange: store.rangeBucket,
    nonce: store.refreshNonce,
  }),
)
</script>

<style scoped>
.widget {
  height: 100%; display: flex; flex-direction: column;
  background: rgba(255,255,255,0.035); border: 1px solid rgba(255,255,255,0.08);
  border-radius: 16px; padding: 14px 16px; overflow: hidden;
  transition: border-color 0.18s, box-shadow 0.18s;
}
.widget:hover { border-color: rgba(255,255,255,0.13); }
.is-customizing { border-style: dashed; border-color: rgba(99,102,241,0.35); }
.is-customizing:hover { border-color: rgba(99,102,241,0.6); }

.w-head { display: flex; align-items: center; gap: 8px; flex-shrink: 0; min-height: 26px; }
.w-titles { display: flex; flex-direction: column; min-width: 0; }
.w-title { font-size: 13px; font-weight: 700; color: #e2e8f0; letter-spacing: -0.01em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.w-sub { font-size: 10px; color: #475569; line-height: 1.2; }
.w-demo {
  font-size: 8.5px; font-weight: 800; letter-spacing: 0.08em; color: #fbbf24;
  background: rgba(251,191,36,0.14); padding: 2px 6px; border-radius: 5px; flex-shrink: 0;
}
.w-spacer { flex: 1; }

.w-btn {
  width: 24px; height: 24px; border-radius: 7px; border: none; background: transparent;
  color: #475569; display: flex; align-items: center; justify-content: center; cursor: pointer;
  transition: background 0.14s, color 0.14s; flex-shrink: 0; text-decoration: none;
}
.w-btn:hover { background: rgba(255,255,255,0.07); color: #cbd5e1; }
.w-btn i { font-size: 12px; }
.w-btn-danger:hover { background: rgba(239,68,68,0.12); color: #f87171; }

.w-drag {
  width: 24px; height: 24px; border-radius: 7px; color: #64748b; cursor: grab;
  display: flex; align-items: center; justify-content: center; flex-shrink: 0;
  background: rgba(99,102,241,0.12);
}
.w-drag:active { cursor: grabbing; }
.w-drag i { font-size: 12px; }

.w-body { flex: 1; min-height: 0; margin-top: 12px; display: flex; flex-direction: column; }
.w-body > * { flex: 1; min-height: 0; }

.w-skeleton {
  flex: 1; border-radius: 12px;
  background: linear-gradient(90deg, rgba(255,255,255,0.03) 25%, rgba(255,255,255,0.06) 50%, rgba(255,255,255,0.03) 75%);
  background-size: 200% 100%; animation: shimmer 1.4s infinite;
}
@keyframes shimmer { 0% { background-position: 200% 0 } 100% { background-position: -200% 0 } }

.w-empty { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; color: #475569; }
.w-empty i { font-size: 24px; }
.w-empty span { font-size: 12px; }
</style>
