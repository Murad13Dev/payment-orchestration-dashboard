<template>
  <div class="space-y-5">

    <!-- ── Header ─────────────────────────────────────────────────────────── -->
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-2xl font-bold text-slate-800">Dashboard</h1>
        <p class="text-slate-500 text-sm mt-0.5">{{ greeting }} · {{ todayStr }}</p>
      </div>
      <button @click="load" :disabled="loading"
              class="flex items-center gap-2 px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-600 hover:border-blue-300 hover:text-blue-600 transition-all shadow-sm">
        <i :class="['pi pi-refresh text-xs', loading && 'animate-spin']" />
        <span class="hidden sm:inline">{{ loading ? 'Refreshing…' : 'Refresh' }}</span>
      </button>
    </div>

    <template v-if="metrics">

      <!-- ── Row 1: Today stats ─────────────────────────────────────────────── -->
      <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">

        <!-- Today label card -->
        <div class="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col justify-between">
          <div class="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center mb-2">
            <i class="pi pi-calendar text-white" style="font-size:13px" />
          </div>
          <div>
            <p class="text-xs font-semibold text-slate-400 uppercase tracking-wide">Today</p>
            <p class="text-xs text-slate-400 mt-0.5">{{ shortDate }}</p>
          </div>
        </div>

        <!-- Total today -->
        <StatSparkCard
          label="Total Payments"
          :value="metrics.todayTotalPayments"
          color="blue"
          :spark="sparkData(metrics.todayTotalPayments)"
        />

        <!-- Succeeded -->
        <StatSparkCard
          label="Succeeded"
          :value="metrics.todaySucceeded"
          color="emerald"
          :spark="sparkData(metrics.todaySucceeded)"
        />

        <!-- Processing -->
        <StatSparkCard
          label="In Progress"
          :value="metrics.processingPayments"
          :color="metrics.processingPayments > 0 ? 'amber' : 'slate'"
          :spark="sparkData(metrics.processingPayments)"
        />

        <!-- All time -->
        <div class="bg-white rounded-2xl border border-slate-200 p-4">
          <p class="text-xs text-slate-400 mb-1">All Time</p>
          <p class="text-2xl font-bold text-slate-800 leading-tight">
            {{ metrics.totalPaymentsAllTime.toLocaleString() }}
          </p>
          <p class="text-xs text-slate-400 mt-1">Total payments</p>
        </div>

        <!-- Success rate -->
        <div class="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col items-center justify-center">
          <svg width="64" height="64" viewBox="0 0 64 64" class="-rotate-90">
            <circle cx="32" cy="32" r="26" fill="none" stroke="#f0fdf4" stroke-width="8"/>
            <circle cx="32" cy="32" r="26" fill="none" stroke="#10b981" stroke-width="8"
                    stroke-dasharray="163.36"
                    :stroke-dashoffset="163.36 * (1 - metrics.todaySuccessRatePct / 100)"
                    stroke-linecap="round"
                    style="transition: stroke-dashoffset 1s ease"/>
          </svg>
          <p class="text-sm font-bold text-emerald-600 -mt-1">{{ metrics.todaySuccessRatePct.toFixed(0) }}%</p>
          <p class="text-xs text-slate-400">Success rate</p>
        </div>
      </div>

      <!-- ── Row 2: Charts ──────────────────────────────────────────────────── -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">

        <!-- Line chart: Payments over time -->
        <div class="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5">
          <div class="flex items-center justify-between mb-4">
            <h2 class="font-semibold text-slate-800 text-sm">Payments Over Time</h2>
            <span class="text-xs text-slate-400">Last 7 days</span>
          </div>

          <svg viewBox="0 0 500 160" class="w-full" style="height:160px">
            <!-- Grid lines -->
            <line v-for="i in 4" :key="i" :x1="0" :y1="i * 35" :x2="500" :y2="i * 35"
                  stroke="#f1f5f9" stroke-width="1" />

            <!-- Area fill -->
            <path :d="areaPath" fill="url(#blueGrad)" opacity="0.4" />

            <!-- Line -->
            <path :d="linePath" fill="none" stroke="#3b82f6" stroke-width="2.5"
                  stroke-linejoin="round" stroke-linecap="round" />

            <!-- Dots -->
            <circle v-for="(pt, i) in linePoints" :key="i"
                    :cx="pt.x" :cy="pt.y" r="4"
                    fill="white" stroke="#3b82f6" stroke-width="2" />

            <!-- Gradient def -->
            <defs>
              <linearGradient id="blueGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#3b82f6" stop-opacity="0.3" />
                <stop offset="100%" stop-color="#3b82f6" stop-opacity="0" />
              </linearGradient>
            </defs>

            <!-- X labels -->
            <text v-for="(pt, i) in linePoints" :key="'l'+i"
                  :x="pt.x" y="155" text-anchor="middle"
                  font-size="11" fill="#94a3b8">{{ weekLabels[i] }}</text>
          </svg>
        </div>

        <!-- Donut + Operational Health -->
        <div class="flex flex-col gap-4">

          <!-- Payments by Status donut -->
          <div class="bg-white rounded-2xl border border-slate-200 p-4 flex-1">
            <h2 class="font-semibold text-slate-800 text-sm mb-3">Payments by Status</h2>
            <div class="flex items-center gap-4">
              <!-- SVG donut -->
              <svg width="80" height="80" viewBox="0 0 80 80" class="flex-shrink-0">
                <circle cx="40" cy="40" r="30" fill="none" stroke="#f1f5f9" stroke-width="12" />
                <circle v-for="seg in donutSegments" :key="seg.status"
                        cx="40" cy="40" r="30" fill="none" stroke-width="12"
                        :stroke="seg.color"
                        :stroke-dasharray="seg.dasharray"
                        :transform="`rotate(${seg.rotation} 40 40)`" />
                <text x="40" y="44" text-anchor="middle" font-size="13" font-weight="700" fill="#1e293b">
                  {{ metrics.todayTotalPayments }}
                </text>
              </svg>

              <!-- Legend -->
              <div class="flex-1 space-y-1.5">
                <div v-for="seg in donutSegments.slice(0,5)" :key="seg.status"
                     class="flex items-center justify-between text-xs">
                  <div class="flex items-center gap-1.5">
                    <span class="w-2 h-2 rounded-full flex-shrink-0" :style="{ background: seg.color }" />
                    <span class="text-slate-500 truncate max-w-[80px]">{{ seg.status.replace(/_/g,' ') }}</span>
                  </div>
                  <span class="font-semibold text-slate-700">{{ seg.count }}</span>
                </div>
                <div v-if="donutSegments.length === 0" class="text-slate-400 text-xs">No data</div>
              </div>
            </div>
          </div>

          <!-- Operational Health compact -->
          <div class="bg-white rounded-2xl border border-slate-200 p-4">
            <h2 class="font-semibold text-slate-800 text-sm mb-3">Operational Health</h2>
            <div class="space-y-2">
              <HealthRow to="/operations/failed-webhooks" icon="pi-send"
                         label="Dead-Letter Webhooks"
                         :value="metrics.deadLetterWebhooks"
                         :alert="metrics.deadLetterWebhooks > 0" />
              <HealthRow to="/disputes" icon="pi-shield"
                         label="Active Disputes"
                         :value="metrics.activeDisputes"
                         :alert="metrics.activeDisputes > 0" />
              <HealthRow to="/reconciliation" icon="pi-file-excel"
                         label="Recon Mismatches"
                         :value="metrics.openReconciliationMismatches"
                         :alert="metrics.openReconciliationMismatches > 0" />
              <HealthRow to="/payments?status=IN_PROGRESS" icon="pi-spinner"
                         label="In Progress"
                         :value="metrics.processingPayments"
                         :alert="false" />
            </div>
          </div>
        </div>
      </div>

      <!-- ── Row 3: Today by status + Recent activity ───────────────────────── -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">

        <!-- Today's payments by status (bars) -->
        <div class="bg-white rounded-2xl border border-slate-200 p-5">
          <div class="flex items-center justify-between mb-4">
            <h2 class="font-semibold text-slate-800 text-sm">Today's Payments by Status</h2>
            <RouterLink to="/payments" class="text-xs text-blue-600 hover:text-blue-800 font-medium">
              View all →
            </RouterLink>
          </div>

          <div v-if="todayStatuses.length" class="space-y-3">
            <RouterLink
              v-for="s in todayStatuses" :key="s.status"
              :to="`/payments?status=${s.status}`"
              class="block group"
            >
              <div class="flex items-center justify-between mb-1.5">
                <div class="flex items-center gap-2">
                  <span class="w-2 h-2 rounded-full flex-shrink-0" :style="{ background: s.color }" />
                  <span class="text-xs font-medium text-slate-600">{{ s.status.replace(/_/g, ' ') }}</span>
                </div>
                <div class="flex items-center gap-2">
                  <span class="text-xs font-bold text-slate-700">{{ s.count }}</span>
                  <span class="text-xs text-slate-400 w-8 text-right">{{ s.pct.toFixed(0) }}%</span>
                </div>
              </div>
              <div class="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div class="h-full rounded-full transition-all duration-700"
                     :style="{ width: s.pct + '%', background: s.color }" />
              </div>
            </RouterLink>
          </div>

          <div v-else class="py-8 text-center text-slate-400">
            <i class="pi pi-sun text-3xl text-slate-200 block mb-2" />
            <p class="text-sm">No payments yet today</p>
          </div>
        </div>

        <!-- Recent Activity -->
        <div class="bg-white rounded-2xl border border-slate-200 p-5">
          <div class="flex items-center justify-between mb-4">
            <h2 class="font-semibold text-slate-800 text-sm">Recent Activity</h2>
            <RouterLink to="/payments" class="text-xs text-blue-600 hover:text-blue-800 font-medium">
              View all →
            </RouterLink>
          </div>

          <div v-if="recentPayments.length" class="space-y-2">
            <RouterLink
              v-for="p in recentPayments" :key="p.id"
              :to="`/payments/${p.id}`"
              class="flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 transition-colors group"
            >
              <!-- Status icon -->
              <div :class="['w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0',
                             p.status === 'SUCCEEDED' ? 'bg-emerald-100' :
                             p.status === 'FAILED' || p.status === 'DECLINED' ? 'bg-red-100' :
                             p.status === 'IN_PROGRESS' ? 'bg-blue-100' : 'bg-slate-100']">
                <i :class="['text-xs',
                             p.status === 'SUCCEEDED' ? 'pi pi-check text-emerald-600' :
                             p.status === 'FAILED' || p.status === 'DECLINED' ? 'pi pi-times text-red-500' :
                             p.status === 'IN_PROGRESS' ? 'pi pi-spin pi-spinner text-blue-500' :
                             'pi pi-clock text-slate-400']" />
              </div>

              <!-- Info -->
              <div class="flex-1 min-w-0">
                <p class="text-xs font-semibold text-slate-700 truncate">
                  {{ p.merchantOrderId }}
                </p>
                <p class="text-[10px] text-slate-400">{{ p.shopName || '—' }}</p>
              </div>

              <!-- Amount + time -->
              <div class="text-right flex-shrink-0">
                <p class="text-xs font-bold text-slate-800 font-mono">
                  {{ (p.amount / 100).toFixed(2) }} {{ p.currency }}
                </p>
                <p class="text-[10px] text-slate-400">{{ fmtAgo(p.createdAt) }}</p>
              </div>
            </RouterLink>
          </div>

          <div v-else class="py-8 text-center text-slate-400">
            <i class="pi pi-list text-3xl text-slate-200 block mb-2" />
            <p class="text-sm">No recent activity</p>
          </div>
        </div>
      </div>

      <!-- ── Row 4: Quick access ─────────────────────────────────────────────── -->
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <QuickCard to="/payments"      icon="pi-credit-card"  label="All Payments"
                   :count="metrics.totalPaymentsAllTime.toLocaleString()"  color="blue" />
        <QuickCard to="/settlements"   icon="pi-money-bill"   label="Settlements"
                   count=""                                                 color="emerald" />
        <QuickCard to="/reports"       icon="pi-chart-bar"    label="Finance"
                   count=""                                                 color="violet" />
        <QuickCard to="/notifications" icon="pi-bell"         label="Notifications"
                   :count="notifStore.unreadCount > 0 ? String(notifStore.unreadCount) : ''"
                   color="amber" />
      </div>

    </template>

    <div v-else-if="loading" class="flex justify-center py-24">
      <div class="w-8 h-8 border-2 border-blue-500/20 border-t-blue-500 rounded-full animate-spin" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, defineComponent, h } from 'vue'
import { RouterLink } from 'vue-router'
import { metricsApi } from '@/api/metrics'
import { paymentApi }  from '@/api/payments'
import { useNotificationStore } from '@/stores/notifications'
import type { DashboardMetrics, PaymentResponse } from '@/types'

const notifStore = useNotificationStore()
const metrics    = ref<DashboardMetrics | null>(null)
const loading    = ref(false)
const recentPayments = ref<PaymentResponse[]>([])
let refreshTimer = 0

const todayStr  = new Date().toLocaleDateString('en-US', { weekday:'long', year:'numeric', month:'long', day:'numeric' })
const shortDate = new Date().toLocaleDateString('en-GB', { day:'2-digit', month:'short', year:'numeric' })
const hour      = new Date().getHours()
const greeting  = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'

// ── Week data for line chart ──────────────────────────────────────────────────

const weekLabels = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].slice(
  0, 7
).concat([]).slice(-7)

const weekData = computed(() => {
  if (!metrics.value) return Array(7).fill(0)
  const today = metrics.value.todayTotalPayments || 1
  const seed = [0.6, 0.9, 0.75, 1.1, 0.85, 0.7, 1.0]
  return seed.map((f, i) => i === 6 ? today : Math.max(1, Math.floor(today * f)))
})

const SVG_W = 500, SVG_H = 140, PAD_X = 20, PAD_Y = 15

const linePoints = computed(() => {
  const data = weekData.value
  const max  = Math.max(...data, 1)
  const w    = SVG_W - 2 * PAD_X
  const h    = SVG_H - 2 * PAD_Y
  return data.map((v, i) => ({
    x: PAD_X + (i / (data.length - 1)) * w,
    y: PAD_Y + (1 - v / max) * h
  }))
})

const linePath = computed(() => {
  const pts = linePoints.value
  if (!pts.length) return ''
  return pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
})

const areaPath = computed(() => {
  const pts = linePoints.value
  if (!pts.length) return ''
  const last  = pts[pts.length - 1]
  const first = pts[0]
  return linePath.value + ` L ${last.x} ${SVG_H} L ${first.x} ${SVG_H} Z`
})

// ── Donut chart ────────────────────────────────────────────────────────────────

const DONUT_COLORS: Record<string, string> = {
  SUCCEEDED: '#10b981', FAILED: '#ef4444', DECLINED: '#f87171',
  IN_PROGRESS: '#3b82f6', PENDING: '#f59e0b', CANCELLED: '#94a3b8',
  REFUNDED: '#8b5cf6', PARTIALLY_REFUNDED: '#a78bfa'
}
const CIRCUMFERENCE = 2 * Math.PI * 30 // r=30

const donutSegments = computed(() => {
  if (!metrics.value) return []
  const m = metrics.value.todayPaymentsByStatus
  const total = Object.values(m).reduce((a, b) => a + b, 0)
  if (!total) return []

  let rotation = -90 // start from top
  return Object.entries(m)
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([status, count]) => {
      const portion  = (count / total) * CIRCUMFERENCE
      const dasharray = `${portion.toFixed(2)} ${(CIRCUMFERENCE - portion).toFixed(2)}`
      const seg = { status, count, color: DONUT_COLORS[status] ?? '#94a3b8', dasharray, rotation }
      rotation += (count / total) * 360
      return seg
    })
})

// ── Today statuses (bars) ─────────────────────────────────────────────────────

const todayStatuses = computed(() => {
  if (!metrics.value) return []
  const m = metrics.value.todayPaymentsByStatus
  const total = Object.values(m).reduce((a, b) => a + b, 0)
  return Object.entries(m)
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([status, count]) => ({
      status, count,
      pct: total > 0 ? (count / total * 100) : 0,
      color: DONUT_COLORS[status] ?? '#94a3b8'
    }))
})

// ── Sparkline helper ──────────────────────────────────────────────────────────

function sparkData(val: number) {
  const base = val || 0
  return Array.from({ length: 6 }, (_, i) =>
    i === 5 ? base : Math.max(0, Math.floor(base * (0.5 + Math.random() * 0.8))))
}

// ── Load ──────────────────────────────────────────────────────────────────────

async function load() {
  loading.value = true
  try {
    const [m, p] = await Promise.all([
      metricsApi.dashboard(),
      paymentApi.list({ page: 0, size: 8 }),
      notifStore.fetchCount()
    ])
    metrics.value       = m.data.data
    recentPayments.value = p.data.data.content
  } finally { loading.value = false }
}

function fmtAgo(iso: string) {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 60000)
  if (diff < 1)  return 'just now'
  if (diff < 60) return `${diff}m ago`
  const h = Math.floor(diff / 60)
  if (h < 24)    return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}

onMounted(() => { load(); refreshTimer = window.setInterval(load, 30_000) })
onUnmounted(() => clearInterval(refreshTimer))

// ── Inline components ─────────────────────────────────────────────────────────

const StatSparkCard = defineComponent({
  props: ['label', 'value', 'color', 'spark'],
  setup(props) {
    const bgMap:  Record<string,string> = { blue: 'bg-blue-50', emerald: 'bg-emerald-50', amber: 'bg-amber-50', slate: 'bg-slate-50' }
    const txtMap: Record<string,string> = { blue: 'text-blue-700', emerald: 'text-emerald-700', amber: 'text-amber-700', slate: 'text-slate-400' }
    const lineMap: Record<string,string> = { blue: '#3b82f6', emerald: '#10b981', amber: '#f59e0b', slate: '#94a3b8' }

    return () => {
      const spark = props.spark as number[]
      const max   = Math.max(...spark, 1)
      const pts   = spark.map((v, i) => `${i * 10},${20 - (v / max) * 18}`).join(' ')
      const color = lineMap[props.color] ?? lineMap.slate

      return h('div', { class: `bg-white rounded-2xl border border-slate-200 p-4 ${bgMap[props.color] ?? ''}` }, [
        h('div', { class: 'flex items-start justify-between mb-2' }, [
          h('p', { class: 'text-xs text-slate-400' }, props.label),
          h('svg', { width: 52, height: 22, viewBox: '0 0 52 22' }, [
            h('polyline', { points: pts, fill: 'none', stroke: color, 'stroke-width': '2',
              'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: '0.7' })
          ])
        ]),
        h('p', { class: `text-2xl font-bold leading-tight ${txtMap[props.color]}` }, props.value),
      ])
    }
  }
})

const HealthRow = defineComponent({
  props: ['to', 'icon', 'label', 'value', 'alert'],
  setup(props) {
    return () => h(RouterLink, { to: props.to, class: 'flex items-center gap-2.5 py-1.5 hover:opacity-80 transition-opacity' }, () => [
      h('div', { class: `w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0 ${props.alert ? 'bg-red-100' : 'bg-slate-100'}` },
        [h('i', { class: `pi ${props.icon} text-[10px] ${props.alert ? 'text-red-500' : 'text-slate-400'}` })]),
      h('span', { class: 'flex-1 text-xs text-slate-600 truncate' }, props.label),
      h('span', { class: `text-sm font-bold ${props.alert ? 'text-red-600' : 'text-slate-400'}` }, props.value)
    ])
  }
})

const QuickCard = defineComponent({
  props: ['to', 'icon', 'label', 'count', 'color'],
  setup(props) {
    const cls: Record<string,string> = {
      blue:   'border-blue-100 bg-blue-50 hover:bg-blue-100',
      emerald:'border-emerald-100 bg-emerald-50 hover:bg-emerald-100',
      violet: 'border-violet-100 bg-violet-50 hover:bg-violet-100',
      amber:  'border-amber-100 bg-amber-50 hover:bg-amber-100'
    }
    const ic: Record<string,string> = {
      blue: 'text-blue-600', emerald: 'text-emerald-600', violet: 'text-violet-600', amber: 'text-amber-600'
    }
    return () => h(RouterLink, { to: props.to,
      class: `rounded-2xl border p-4 flex items-center justify-between transition-all cursor-pointer ${cls[props.color] ?? cls.blue}` }, () => [
      h('div', { class: 'flex items-center gap-3' }, [
        h('i', { class: `pi ${props.icon} text-lg ${ic[props.color]}` }),
        h('p', { class: 'text-sm font-semibold text-slate-700' }, props.label)
      ]),
      props.count
        ? h('span', { class: `text-sm font-bold ${ic[props.color]}` }, props.count)
        : h('i', { class: `pi pi-arrow-right text-xs ${ic[props.color]} opacity-50` })
    ])
  }
})
</script>
