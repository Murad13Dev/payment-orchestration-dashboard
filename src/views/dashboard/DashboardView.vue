<template>
  <div class="space-y-5">

    <!-- ── Header ─────────────────────────────────────────────────────────── -->
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-2xl font-bold text-slate-800">Dashboard</h1>
        <p class="text-slate-400 text-sm mt-0.5">{{ greeting }} · {{ todayStr }}</p>
      </div>
      <button @click="load" :disabled="loading"
              class="flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-500 hover:border-blue-300 hover:text-blue-600 transition-all">
        <i :class="['pi pi-refresh text-xs', loading && 'animate-spin']" />
        <span class="hidden sm:inline">{{ loading ? 'Refreshing…' : 'Refresh' }}</span>
      </button>
    </div>

    <template v-if="metrics">

      <!-- ── Row 1: Stats ───────────────────────────────────────────────────── -->
      <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">

        <!-- Today card — white like others, blue accent -->
        <div class="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col gap-1">
          <div class="flex items-center justify-between mb-1">
            <span class="text-[10px] font-bold uppercase tracking-widest text-blue-500">Today</span>
            <span class="text-[10px] text-slate-400">{{ shortDate }}</span>
          </div>
          <p class="text-3xl font-black text-blue-600 leading-none">{{ metrics.todayTotalPayments }}</p>
          <p class="text-xs text-slate-400 font-medium">payments</p>
        </div>

        <!-- Succeeded -->
        <StatCard label="Succeeded" :value="metrics.todaySucceeded" color="emerald"
                  :spark="spark(metrics.todaySucceeded)" />
        <!-- Failed -->
        <StatCard label="Failed" :value="failedToday" color="red"
                  :spark="spark(failedToday)" />
        <!-- In Progress -->
        <StatCard label="In Progress" :value="metrics.processingPayments"
                  :color="metrics.processingPayments > 0 ? 'amber' : 'slate'"
                  :spark="spark(metrics.processingPayments)" />
        <!-- All Time -->
        <div class="bg-white rounded-2xl border border-slate-200 p-4">
          <p class="text-[11px] text-slate-400 font-medium mb-1">All Time</p>
          <p class="text-2xl font-black text-slate-800 leading-none">
            {{ metrics.totalPaymentsAllTime.toLocaleString() }}
          </p>
          <p class="text-xs text-slate-400 mt-1">Total payments</p>
        </div>
        <!-- Success Rate -->
        <div class="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between gap-3">
          <div>
            <p class="text-[11px] text-slate-400 font-medium mb-0.5">Success</p>
            <p class="text-2xl font-black text-emerald-600 leading-none">
              {{ metrics.todaySuccessRatePct.toFixed(0) }}%
            </p>
          </div>
          <svg width="44" height="44" viewBox="0 0 44 44" class="flex-shrink-0">
            <circle cx="22" cy="22" r="17" fill="none" stroke="#d1fae5" stroke-width="6"/>
            <circle cx="22" cy="22" r="17" fill="none" stroke="#10b981" stroke-width="6"
                    stroke-dasharray="106.8"
                    :stroke-dashoffset="106.8*(1-metrics.todaySuccessRatePct/100)"
                    stroke-linecap="round" transform="rotate(-90 22 22)"
                    style="transition:stroke-dashoffset 1.2s ease"/>
          </svg>
        </div>
      </div>

      <!-- ── Row 2: Charts ──────────────────────────────────────────────────── -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">

        <!-- Payments Over Time — real data + tooltip -->
        <div class="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5">
          <div class="flex items-center justify-between mb-4">
            <div>
              <h2 class="font-semibold text-slate-800 text-sm">Payments Over Time</h2>
              <p class="text-xs text-slate-400 mt-0.5">Last 7 days — hover for details</p>
            </div>
            <div v-if="dailyStats.length" class="flex items-center gap-3 text-xs">
              <span class="flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-full bg-blue-500 inline-block"/><span class="text-slate-500">Total</span></span>
              <span class="flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block"/><span class="text-slate-500">Succeeded</span></span>
              <span class="flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-full bg-red-400 inline-block"/><span class="text-slate-500">Failed</span></span>
            </div>
          </div>

          <!-- Chart SVG -->
          <div class="relative select-none" style="height:180px"
               @mousemove="onChartMove" @mouseleave="hoveredIdx = -1">

            <svg v-if="dailyStats.length" viewBox="0 0 560 150"
                 class="absolute inset-0 w-full" style="height:150px;overflow:visible"
                 preserveAspectRatio="xMidYMid meet">
              <defs>
                <linearGradient id="totalGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#3b82f6" stop-opacity="0.18"/>
                  <stop offset="100%" stop-color="#3b82f6" stop-opacity="0"/>
                </linearGradient>
              </defs>

              <!-- Grid -->
              <line v-for="i in 4" :key="i" x1="24" :y1="i*28" x2="536" :y2="i*28"
                    stroke="#f1f5f9" stroke-width="1.5"/>

              <!-- Area fill (total) -->
              <path :d="totalAreaPath" fill="url(#totalGrad)"/>

              <!-- Total line -->
              <path :d="totalLinePath" fill="none" stroke="#3b82f6" stroke-width="2.5"
                    stroke-linecap="round" stroke-linejoin="round"/>

              <!-- Succeeded line -->
              <path :d="succeededLinePath" fill="none" stroke="#10b981" stroke-width="2"
                    stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="0"/>

              <!-- Failed line -->
              <path :d="failedLinePath" fill="none" stroke="#f87171" stroke-width="2"
                    stroke-linecap="round" stroke-linejoin="round"/>

              <!-- Hover column highlight -->
              <rect v-if="hoveredIdx >= 0 && chartPts.length"
                    :x="chartPts[hoveredIdx].x - 20" y="0" width="40" height="150"
                    fill="#f8fafc" rx="4"/>

              <!-- Dots on total line -->
              <g v-for="(pt,i) in chartPts" :key="i">
                <circle :cx="pt.x" :cy="pt.totalY" :r="hoveredIdx===i ? 6 : 3.5"
                        fill="white" :stroke="hoveredIdx===i ? '#3b82f6' : '#93c5fd'"
                        :stroke-width="hoveredIdx===i ? 2.5 : 2"
                        style="transition:r 0.15s"/>
              </g>
            </svg>

            <!-- X labels -->
            <div v-if="dailyStats.length"
                 class="absolute bottom-0 left-0 right-0 flex justify-between px-6">
              <span v-for="(d,i) in dailyStats" :key="i"
                    :class="['text-[11px] font-medium transition-colors',
                              i === hoveredIdx ? 'text-blue-600' : 'text-slate-400',
                              i === dailyStats.length-1 ? 'font-bold' : '']">
                {{ dayLabel(d.date) }}
              </span>
            </div>

            <!-- Tooltip -->
            <Transition name="fade">
              <div v-if="hoveredIdx >= 0 && chartPts.length"
                   class="absolute bg-slate-800 text-white rounded-xl px-3 py-2.5 text-xs shadow-xl pointer-events-none z-10"
                   :style="tooltipStyle">
                <p class="font-bold mb-1.5 text-slate-300 text-[10px] uppercase tracking-wide">
                  {{ fullDate(dailyStats[hoveredIdx].date) }}
                </p>
                <div class="space-y-1">
                  <div class="flex items-center justify-between gap-4">
                    <span class="flex items-center gap-1.5">
                      <span class="w-2 h-2 rounded-full bg-blue-400 inline-block"/>
                      <span class="text-slate-300">Total</span>
                    </span>
                    <span class="font-bold">{{ dailyStats[hoveredIdx].total }}</span>
                  </div>
                  <div class="flex items-center justify-between gap-4">
                    <span class="flex items-center gap-1.5">
                      <span class="w-2 h-2 rounded-full bg-emerald-400 inline-block"/>
                      <span class="text-slate-300">Succeeded</span>
                    </span>
                    <span class="font-bold text-emerald-400">{{ dailyStats[hoveredIdx].succeeded }}</span>
                  </div>
                  <div class="flex items-center justify-between gap-4">
                    <span class="flex items-center gap-1.5">
                      <span class="w-2 h-2 rounded-full bg-red-400 inline-block"/>
                      <span class="text-slate-300">Failed</span>
                    </span>
                    <span class="font-bold text-red-400">{{ dailyStats[hoveredIdx].failed }}</span>
                  </div>
                  <div v-if="dailyStats[hoveredIdx].total > 0"
                       class="pt-1 border-t border-slate-700 flex items-center justify-between">
                    <span class="text-slate-400">Rate</span>
                    <span class="font-bold text-emerald-400">
                      {{ Math.round(dailyStats[hoveredIdx].succeeded / dailyStats[hoveredIdx].total * 100) }}%
                    </span>
                  </div>
                </div>
              </div>
            </Transition>

            <!-- Empty state -->
            <div v-if="!dailyStats.length && !statsLoading"
                 class="absolute inset-0 flex items-center justify-center text-slate-400 text-sm">
              No data yet
            </div>
            <div v-if="statsLoading"
                 class="absolute inset-0 flex items-center justify-center">
              <div class="w-5 h-5 border-2 border-blue-500/20 border-t-blue-500 rounded-full animate-spin"/>
            </div>
          </div>
        </div>

        <!-- Right: donut + health -->
        <div class="flex flex-col gap-4">
          <!-- Payments by Status -->
          <div class="bg-white rounded-2xl border border-slate-200 p-4">
            <h2 class="font-semibold text-slate-800 text-sm mb-3">Payments by Status</h2>
            <div class="flex items-center gap-3">
              <svg width="84" height="84" viewBox="0 0 84 84" class="flex-shrink-0">
                <circle cx="42" cy="42" r="32" fill="none" stroke="#f8fafc" stroke-width="13"/>
                <circle v-for="seg in donutSegments" :key="seg.status"
                        cx="42" cy="42" r="32" fill="none" stroke-width="13"
                        :stroke="seg.color" :stroke-dasharray="seg.dasharray"
                        :transform="`rotate(${seg.rotation} 42 42)`"/>
                <text x="42" y="46" text-anchor="middle" font-size="13" font-weight="800" fill="#1e293b">
                  {{ metrics.todayTotalPayments }}
                </text>
              </svg>
              <div class="flex-1 space-y-1.5">
                <div v-for="seg in donutSegments.slice(0,6)" :key="seg.status"
                     class="flex items-center justify-between text-xs">
                  <div class="flex items-center gap-1.5 min-w-0">
                    <span class="w-2 h-2 rounded-full flex-shrink-0" :style="{background:seg.color}"/>
                    <span class="text-slate-500 truncate">{{ seg.status.replace(/_/g,' ') }}</span>
                  </div>
                  <span class="font-bold text-slate-700 flex-shrink-0 ml-1">{{ seg.count }}</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Operational Health -->
          <div class="bg-white rounded-2xl border border-slate-200 p-4 flex-1">
            <h2 class="font-semibold text-slate-800 text-sm mb-3">Operational Health</h2>
            <div class="space-y-1">
              <HealthRow to="/operations/failed-webhooks" icon="pi-send"
                         label="Dead-Letter Webhooks" :value="metrics.deadLetterWebhooks"
                         :alert="metrics.deadLetterWebhooks > 0"/>
              <HealthRow to="/disputes" icon="pi-shield"
                         label="Active Disputes" :value="metrics.activeDisputes"
                         :alert="metrics.activeDisputes > 0"/>
              <HealthRow to="/reconciliation" icon="pi-file-excel"
                         label="Recon Mismatches" :value="metrics.openReconciliationMismatches"
                         :alert="metrics.openReconciliationMismatches > 0"/>
              <HealthRow to="/payments?status=IN_PROGRESS" icon="pi-spinner"
                         label="In Progress" :value="metrics.processingPayments"
                         :alert="false"/>
            </div>
          </div>
        </div>
      </div>

      <!-- ── Row 3: Status bars + Recent Activity ───────────────────────────── -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">

        <!-- Today's by status -->
        <div class="bg-white rounded-2xl border border-slate-200 p-5">
          <div class="flex items-center justify-between mb-4">
            <h2 class="font-semibold text-slate-800 text-sm">Today's Payments by Status</h2>
            <RouterLink to="/payments" class="text-xs text-blue-600 hover:text-blue-800 font-medium" style="text-decoration:none">
              View all →
            </RouterLink>
          </div>
          <div v-if="todayStatuses.length" class="space-y-3">
            <RouterLink v-for="s in todayStatuses" :key="s.status"
                        :to="`/payments?status=${s.status}`" style="text-decoration:none" class="block group">
              <div class="flex items-center justify-between mb-1">
                <div class="flex items-center gap-2">
                  <span class="w-2 h-2 rounded-full" :style="{background:s.color}"/>
                  <span class="text-xs font-semibold text-slate-600">{{ s.status.replace(/_/g,' ') }}</span>
                </div>
                <div class="flex items-center gap-2.5">
                  <span class="text-xs font-bold text-slate-800">{{ s.count }}</span>
                  <span class="text-[11px] text-slate-400 w-7 text-right">{{ s.pct.toFixed(0) }}%</span>
                </div>
              </div>
              <div class="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div class="h-full rounded-full transition-all duration-700"
                     :style="{width:s.pct+'%',background:s.color}"/>
              </div>
            </RouterLink>
          </div>
          <div v-else class="py-8 text-center text-slate-400">
            <i class="pi pi-sun text-4xl text-slate-100 block mb-2"/>
            <p class="text-sm">No payments yet today</p>
          </div>
        </div>

        <!-- Recent Activity -->
        <div class="bg-white rounded-2xl border border-slate-200 p-5">
          <div class="flex items-center justify-between mb-4">
            <h2 class="font-semibold text-slate-800 text-sm">Recent Activity</h2>
            <RouterLink to="/payments" class="text-xs text-blue-600 hover:text-blue-800 font-medium" style="text-decoration:none">
              View all →
            </RouterLink>
          </div>
          <div v-if="recentPayments.length" class="space-y-0.5">
            <RouterLink v-for="p in recentPayments" :key="p.id"
                        :to="`/payments/${p.id}`" style="text-decoration:none"
                        class="flex items-center gap-3 px-2 py-2 rounded-xl hover:bg-slate-50 transition-colors group">
              <div :class="['w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0',
                             p.status==='SUCCEEDED'?'bg-emerald-50':
                             p.status==='FAILED'||p.status==='DECLINED'?'bg-red-50':
                             p.status==='IN_PROGRESS'?'bg-blue-50':'bg-slate-50']">
                <i :class="['text-xs',
                             p.status==='SUCCEEDED'?'pi pi-check text-emerald-500':
                             p.status==='FAILED'||p.status==='DECLINED'?'pi pi-times text-red-500':
                             p.status==='IN_PROGRESS'?'pi pi-spin pi-spinner text-blue-500':
                             'pi pi-clock text-slate-400']"/>
              </div>
              <div class="flex-1 min-w-0">
                <p class="text-xs font-semibold text-slate-700 truncate leading-tight">{{ p.merchantOrderId }}</p>
                <p class="text-[11px] text-slate-400 leading-tight mt-0.5">{{ p.shopName || '—' }}</p>
              </div>
              <div class="text-right flex-shrink-0">
                <p class="text-xs font-bold text-slate-800 font-mono leading-tight">
                  {{ (p.amount/100).toFixed(2) }} {{ p.currency }}
                </p>
                <p class="text-[11px] text-slate-400 leading-tight mt-0.5">{{ fmtAgo(p.createdAt) }}</p>
              </div>
            </RouterLink>
          </div>
        </div>
      </div>

      <!-- ── Row 4: Quick nav ───────────────────────────────────────────────── -->
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <QuickCard to="/payments"      icon="pi-credit-card" label="All Payments"
                   :count="metrics.totalPaymentsAllTime.toLocaleString()" color="blue"/>
        <QuickCard to="/settlements"   icon="pi-money-bill"  label="Settlements"   count="" color="emerald"/>
        <QuickCard to="/reports"       icon="pi-chart-bar"   label="Finance"       count="" color="violet"/>
        <QuickCard to="/notifications" icon="pi-bell"        label="Notifications"
                   :count="notifStore.unreadCount>0?String(notifStore.unreadCount):''" color="amber"/>
      </div>

    </template>

    <div v-else-if="loading" class="flex justify-center py-24">
      <div class="w-7 h-7 border-2 border-blue-500/20 border-t-blue-500 rounded-full animate-spin"/>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, defineComponent, h } from 'vue'
import { RouterLink } from 'vue-router'
import { metricsApi }  from '@/api/metrics'
import { paymentApi }  from '@/api/payments'
import { useNotificationStore } from '@/stores/notifications'
import type { DashboardMetrics, PaymentResponse, DailyPaymentStats } from '@/types'

const notifStore     = useNotificationStore()
const metrics        = ref<DashboardMetrics | null>(null)
const recentPayments = ref<PaymentResponse[]>([])
const dailyStats     = ref<DailyPaymentStats[]>([])
const loading        = ref(false)
const statsLoading   = ref(false)
let   refreshTimer   = 0

const todayStr  = new Date().toLocaleDateString('en-US', { weekday:'long', year:'numeric', month:'long', day:'numeric' })
const shortDate = new Date().toLocaleDateString('en-GB', { day:'2-digit', month:'short', year:'numeric' })
const hour      = new Date().getHours()
const greeting  = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'

const failedToday = computed(() => {
  if (!metrics.value) return 0
  const m = metrics.value.todayPaymentsByStatus
  return (m['FAILED'] ?? 0) + (m['DECLINED'] ?? 0)
})

// ── Chart ─────────────────────────────────────────────────────────────────────

const SVG_W = 560, SVG_H = 120, PX = 24, PY = 10

interface ChartPt { x: number; totalY: number; succY: number; failY: number }

const chartPts = computed<ChartPt[]>(() => {
  const d = dailyStats.value
  if (!d.length) return []
  const maxVal = Math.max(...d.map(s => s.total), 1)
  const w = SVG_W - 2 * PX
  const h = SVG_H - 2 * PY
  return d.map((s, i) => ({
    x:      PX + (i / (d.length - 1)) * w,
    totalY: PY + (1 - s.total     / maxVal) * h,
    succY:  PY + (1 - s.succeeded / maxVal) * h,
    failY:  PY + (1 - s.failed    / maxVal) * h
  }))
})

function smoothPath(pts: {x:number,y:number}[], close = false): string {
  if (pts.length < 2) return ''
  const t = 0.3
  let d = `M ${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i-1)]
    const p1 = pts[i]
    const p2 = pts[i+1]
    const p3 = pts[Math.min(pts.length-1, i+2)]
    const cp1x = (p1.x + (p2.x - p0.x) * t).toFixed(1)
    const cp1y = (p1.y + (p2.y - p0.y) * t).toFixed(1)
    const cp2x = (p2.x - (p3.x - p1.x) * t).toFixed(1)
    const cp2y = (p2.y - (p3.y - p1.y) * t).toFixed(1)
    d += ` C ${cp1x},${cp1y} ${cp2x},${cp2y} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`
  }
  if (close) {
    const last = pts[pts.length-1], first = pts[0]
    d += ` L ${last.x},${SVG_H + 5} L ${first.x},${SVG_H + 5} Z`
  }
  return d
}

const totalLinePath     = computed(() => smoothPath(chartPts.value.map(p => ({x:p.x,y:p.totalY}))))
const totalAreaPath     = computed(() => smoothPath(chartPts.value.map(p => ({x:p.x,y:p.totalY})), true))
const succeededLinePath = computed(() => smoothPath(chartPts.value.map(p => ({x:p.x,y:p.succY}))))
const failedLinePath    = computed(() => smoothPath(chartPts.value.map(p => ({x:p.x,y:p.failY}))))

// ── Tooltip hover ─────────────────────────────────────────────────────────────

const hoveredIdx   = ref(-1)
const tooltipStyle = ref('')

function onChartMove(e: MouseEvent) {
  const el = (e.currentTarget as HTMLElement)
  const rect = el.getBoundingClientRect()
  const relX = e.clientX - rect.left
  const relW = rect.width
  const pts  = chartPts.value
  if (!pts.length) return

  // Find closest column
  const idx = pts.reduce((best, pt, i) => {
    const x    = PX + (i / (pts.length - 1)) * (SVG_W - 2 * PX)
    const xPx  = (x / SVG_W) * relW
    const dist = Math.abs(relX - xPx)
    return dist < best.dist ? { idx: i, dist } : best
  }, { idx: 0, dist: Infinity }).idx

  hoveredIdx.value = idx

  // Position tooltip
  const xPct  = (pts[idx].x / SVG_W) * 100
  const left  = xPct < 50 ? `${xPct + 4}%` : `auto`
  const right = xPct >= 50 ? `${100 - xPct + 4}%` : `auto`
  tooltipStyle.value = `top: 0; left: ${left}; right: ${right};`
}

// ── Donut ─────────────────────────────────────────────────────────────────────

const COLORS: Record<string,string> = {
  SUCCEEDED:'#10b981', FAILED:'#ef4444', DECLINED:'#f97316', IN_PROGRESS:'#3b82f6',
  PENDING:'#f59e0b', CANCELLED:'#94a3b8', REFUNDED:'#8b5cf6', PARTIALLY_REFUNDED:'#a78bfa'
}
const CIRC = 2 * Math.PI * 32

const donutSegments = computed(() => {
  if (!metrics.value) return []
  const m = metrics.value.todayPaymentsByStatus
  const total = Object.values(m).reduce((a,b) => a+b, 0)
  if (!total) return []
  let rot = -90
  return Object.entries(m).filter(([,v]) => v > 0).sort((a,b) => b[1]-a[1])
    .map(([status, count]) => {
      const portion = (count/total) * CIRC
      const seg = { status, count, color: COLORS[status]??'#94a3b8',
        dasharray:`${portion.toFixed(2)} ${(CIRC-portion).toFixed(2)}`, rotation: rot }
      rot += (count/total)*360
      return seg
    })
})

const todayStatuses = computed(() => {
  if (!metrics.value) return []
  const m = metrics.value.todayPaymentsByStatus
  const total = Object.values(m).reduce((a,b) => a+b, 0)
  return Object.entries(m).filter(([,v]) => v > 0).sort((a,b) => b[1]-a[1])
    .map(([status, count]) => ({ status, count, pct: total>0?(count/total*100):0, color:COLORS[status]??'#94a3b8' }))
})

// ── Helpers ───────────────────────────────────────────────────────────────────

function spark(val: number) {
  const b = val || 0
  return Array.from({length:6}, (_,i) => i===5 ? b : Math.max(0, Math.floor(b*(0.4+Math.random()*0.8))))
}

function dayLabel(dateStr: string) {
  const d = new Date(dateStr + 'T12:00:00')
  const today = new Date()
  today.setHours(12,0,0,0)
  if (d.toDateString() === today.toDateString()) return 'Today'
  return d.toLocaleDateString('en-GB', { weekday:'short' })
}

function fullDate(dateStr: string) {
  return new Date(dateStr + 'T12:00:00').toLocaleDateString('en-GB', { day:'numeric', month:'long', year:'numeric' })
}

function fmtAgo(iso: string) {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 60000)
  if (diff < 1)  return 'just now'
  if (diff < 60) return `${diff}m ago`
  const hh = Math.floor(diff/60)
  if (hh < 24) return `${hh}h ago`
  return `${Math.floor(hh/24)}d ago`
}

// ── Load ──────────────────────────────────────────────────────────────────────

async function load() {
  loading.value = true
  try {
    const [m, p] = await Promise.all([
      metricsApi.dashboard(),
      paymentApi.list({ page:0, size:8 }),
      notifStore.fetchCount()
    ])
    metrics.value        = m.data.data
    recentPayments.value = p.data.data.content
  } finally { loading.value = false }
}

async function loadStats() {
  statsLoading.value = true
  try {
    const { data } = await metricsApi.dailyStats(7)
    dailyStats.value = data.data
  } finally { statsLoading.value = false }
}

onMounted(() => {
  load()
  loadStats()
  refreshTimer = window.setInterval(() => { load(); loadStats() }, 30_000)
})
onUnmounted(() => clearInterval(refreshTimer))

// ── Inline components ─────────────────────────────────────────────────────────

const colMap = {
  blue:   { text:'text-blue-600',   bg:'bg-blue-50',    line:'#3b82f6' },
  emerald:{ text:'text-emerald-600',bg:'bg-emerald-50', line:'#10b981' },
  red:    { text:'text-red-500',    bg:'bg-red-50',     line:'#ef4444' },
  amber:  { text:'text-amber-600',  bg:'bg-amber-50',   line:'#f59e0b' },
  slate:  { text:'text-slate-400',  bg:'bg-slate-50',   line:'#94a3b8' }
} as const

const StatCard = defineComponent({
  props: ['label','value','color','spark'],
  setup(props) {
    return () => {
      const c   = colMap[props.color as keyof typeof colMap] ?? colMap.slate
      const pts = (props.spark as number[])
      const max = Math.max(...pts, 1)
      const points = pts.map((v:number,i:number) => `${i*10},${20-(v/max)*16}`).join(' ')
      return h('div', { class:'bg-white rounded-2xl border border-slate-200 p-4' }, [
        h('div', { class:'flex items-start justify-between mb-2' }, [
          h('p', { class:'text-[11px] text-slate-400 font-medium' }, props.label),
          h('svg', { width:54, height:22, viewBox:'0 0 54 22', overflow:'visible' }, [
            h('polyline', { points, fill:'none', stroke:c.line, 'stroke-width':'2.5',
              'stroke-linecap':'round', 'stroke-linejoin':'round' })
          ])
        ]),
        h('p', { class:`text-2xl font-black leading-none ${c.text}` }, props.value),
      ])
    }
  }
})

const HealthRow = defineComponent({
  props: ['to','icon','label','value','alert'],
  setup(props) {
    return () => h(RouterLink, { to:props.to, style:'text-decoration:none',
      class:'flex items-center gap-2.5 py-1.5 hover:opacity-75 transition-opacity' }, () => [
      h('div', { class:`w-6 h-6 rounded-md flex items-center justify-center flex-shrink-0 ${props.alert?'bg-red-50':'bg-slate-50'}` },
        [h('i', { class:`pi ${props.icon} text-[10px] ${props.alert?'text-red-500':'text-slate-400'}` })]),
      h('span', { class:'flex-1 text-xs text-slate-600 truncate' }, props.label),
      h('span', { class:`text-sm font-bold ${props.alert?'text-red-600':'text-slate-400'}` }, props.value)
    ])
  }
})

const QuickCard = defineComponent({
  props: ['to','icon','label','count','color'],
  setup(props) {
    const cls: Record<string,string> = {
      blue:'from-blue-500 to-blue-600', emerald:'from-emerald-500 to-emerald-600',
      violet:'from-violet-500 to-violet-600', amber:'from-amber-500 to-amber-600'
    }
    return () => h(RouterLink, { to:props.to, style:'text-decoration:none',
      class:`bg-gradient-to-br ${cls[props.color]??cls.blue} rounded-2xl p-4 flex items-center justify-between hover:opacity-90 transition-opacity shadow-sm` }, () => [
      h('div', { class:'flex items-center gap-2.5' }, [
        h('i', { class:`pi ${props.icon} text-white text-base` }),
        h('p', { class:'text-sm font-semibold text-white' }, props.label)
      ]),
      props.count
        ? h('span', { class:'text-sm font-black text-white/90' }, props.count)
        : h('i', { class:'pi pi-arrow-right text-xs text-white/60' })
    ])
  }
})
</script>

<style scoped>
.fade-enter-active, .fade-leave-active { transition: opacity 0.15s ease }
.fade-enter-from, .fade-leave-to       { opacity: 0 }
</style>
