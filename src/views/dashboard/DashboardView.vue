<template>
  <div class="space-y-4">

    <!-- ── Header ─────────────────────────────────────────────────────────── -->
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-2xl font-bold text-slate-800">Dashboard</h1>
        <p class="text-slate-400 text-sm mt-0.5">{{ greeting }} · {{ todayStr }}</p>
      </div>
      <button @click="load" :disabled="loading"
              class="flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-500 hover:border-blue-300 hover:text-blue-600 transition-all">
        <i :class="['pi pi-refresh text-xs', loading && 'animate-spin']" />
        Refresh
      </button>
    </div>

    <template v-if="metrics">

      <!-- ── Row 1: Stats (Today gauge + 3 metric cards) ─────────────────── -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">

        <!-- Today — circular gauge -->
        <div class="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col items-center justify-center gap-2">
          <p class="text-xs font-semibold text-slate-400 uppercase tracking-widest self-start">Today</p>
          <div class="relative flex items-center justify-center my-1">
            <svg width="80" height="80" viewBox="0 0 80 80">
              <!-- Background track -->
              <circle cx="40" cy="40" r="32" fill="none" stroke="#f1f5f9" stroke-width="8"/>
              <!-- Progress arc -->
              <circle cx="40" cy="40" r="32" fill="none"
                      stroke="#3b82f6" stroke-width="8"
                      stroke-dasharray="201.06"
                      :stroke-dashoffset="201.06 * (1 - metrics.todaySuccessRatePct / 100)"
                      stroke-linecap="round"
                      transform="rotate(-90 40 40)"
                      style="transition: stroke-dashoffset 1.2s ease"/>
            </svg>
            <div class="absolute text-center">
              <p class="text-lg font-black text-blue-600 leading-none">{{ metrics.todaySuccessRatePct.toFixed(0) }}%</p>
            </div>
          </div>
          <p class="text-xs text-slate-400">{{ metrics.todaySucceeded }} succeeded</p>
        </div>

        <!-- Payment Today -->
        <div class="bg-white rounded-2xl border border-slate-200 p-4">
          <p class="text-xs text-slate-400 font-medium mb-1">Payment Today</p>
          <div class="flex items-end justify-between">
            <p class="text-3xl font-black text-slate-800 leading-none">{{ metrics.todayTotalPayments }}</p>
            <Sparkline :data="sparkTotal" color="#3b82f6" />
          </div>
          <p class="text-xs text-slate-400 mt-2">All statuses</p>
        </div>

        <!-- All Time Payments -->
        <div class="bg-white rounded-2xl border border-slate-200 p-4">
          <p class="text-xs text-slate-400 font-medium mb-1">All Time Payments</p>
          <div class="flex items-end justify-between">
            <p class="text-3xl font-black text-slate-800 leading-none">{{ metrics.totalPaymentsAllTime.toLocaleString() }}</p>
            <Sparkline :data="sparkSucceeded" color="#10b981" />
          </div>
          <p class="text-xs text-slate-400 mt-2">Total lifetime</p>
        </div>

        <!-- In Progress -->
        <div class="bg-white rounded-2xl border border-slate-200 p-4">
          <p class="text-xs text-slate-400 font-medium mb-1">In Progress</p>
          <div class="flex items-end justify-between">
            <p class="text-3xl font-black leading-none"
               :class="metrics.processingPayments > 0 ? 'text-amber-500' : 'text-slate-300'">
              {{ metrics.processingPayments }}
            </p>
            <Sparkline :data="sparkInProgress" :color="metrics.processingPayments > 0 ? '#f59e0b' : '#e2e8f0'" />
          </div>
          <p class="text-xs mt-2" :class="metrics.processingPayments > 0 ? 'text-amber-500' : 'text-slate-400'">
            {{ metrics.processingPayments > 0 ? 'Processing now' : 'None active' }}
          </p>
        </div>
      </div>

      <!-- ── Row 2: Charts ──────────────────────────────────────────────────── -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">

        <!-- Left: Payments Over Time -->
        <div class="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5">
          <div class="flex items-center justify-between mb-4">
            <h2 class="font-semibold text-slate-800 text-sm">Payments Over Time</h2>
            <div class="flex items-center gap-3 text-xs text-slate-400">
              <span class="flex items-center gap-1.5"><span class="w-2 h-2 rounded-full bg-blue-500 inline-block"/>Total</span>
              <span class="flex items-center gap-1.5"><span class="w-2 h-2 rounded-full bg-emerald-500 inline-block"/>Succeeded</span>
              <span class="flex items-center gap-1.5"><span class="w-2 h-2 rounded-full bg-red-400 inline-block"/>Failed</span>
            </div>
          </div>

          <div class="relative" style="height:160px"
               @mousemove="onChartMove" @mouseleave="hoveredIdx=-1">
            <svg v-if="dailyStats.length" viewBox="0 0 560 130"
                 class="absolute inset-0 w-full overflow-visible" style="height:130px"
                 preserveAspectRatio="xMidYMid meet">
              <defs>
                <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#3b82f6" stop-opacity="0.15"/>
                  <stop offset="100%" stop-color="#3b82f6" stop-opacity="0"/>
                </linearGradient>
              </defs>
              <line v-for="i in 4" :key="i" x1="24" :y1="i*28" x2="536" :y2="i*28" stroke="#f1f5f9" stroke-width="1.5"/>
              <path :d="totalAreaPath" fill="url(#g1)"/>
              <path :d="totalLinePath"     fill="none" stroke="#3b82f6" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
              <path :d="succeededLinePath" fill="none" stroke="#10b981" stroke-width="2"   stroke-linecap="round" stroke-linejoin="round"/>
              <path :d="failedLinePath"    fill="none" stroke="#f87171" stroke-width="2"   stroke-linecap="round" stroke-linejoin="round"/>
              <rect v-if="hoveredIdx>=0 && chartPts.length"
                    :x="chartPts[hoveredIdx].x-22" y="0" width="44" height="130"
                    fill="#f8fafc" rx="3"/>
              <g v-for="(pt,i) in chartPts" :key="i">
                <circle :cx="pt.x" :cy="pt.totalY" :r="hoveredIdx===i?5.5:3.5"
                        fill="white" :stroke="hoveredIdx===i?'#3b82f6':'#93c5fd'"
                        :stroke-width="hoveredIdx===i?2.5:2"
                        style="transition:r 0.12s"/>
              </g>
            </svg>

            <!-- X labels -->
            <div v-if="dailyStats.length"
                 class="absolute bottom-0 left-0 right-0 flex justify-between px-6">
              <span v-for="(d,i) in dailyStats" :key="i"
                    :class="['text-[11px] font-medium',i===hoveredIdx?'text-blue-600 font-semibold':'text-slate-400',
                              i===dailyStats.length-1?'text-blue-500 font-bold':'']">
                {{ dayLabel(d.date) }}
              </span>
            </div>

            <!-- Tooltip -->
            <Transition name="fade">
              <div v-if="hoveredIdx>=0 && chartPts.length"
                   class="absolute bg-slate-800 text-white rounded-xl px-3 py-2.5 text-xs shadow-xl pointer-events-none z-20 min-w-[140px]"
                   :style="tooltipStyle">
                <p class="text-slate-300 text-[10px] font-bold uppercase tracking-wide mb-1.5">{{ fullDate(dailyStats[hoveredIdx].date) }}</p>
                <div class="space-y-1">
                  <div class="flex justify-between gap-4"><span class="flex items-center gap-1.5"><span class="w-1.5 h-1.5 rounded-full bg-blue-400 inline-block"/>Total</span><span class="font-bold">{{ dailyStats[hoveredIdx].total }}</span></div>
                  <div class="flex justify-between gap-4"><span class="flex items-center gap-1.5"><span class="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block"/>Succeeded</span><span class="font-bold text-emerald-400">{{ dailyStats[hoveredIdx].succeeded }}</span></div>
                  <div class="flex justify-between gap-4"><span class="flex items-center gap-1.5"><span class="w-1.5 h-1.5 rounded-full bg-red-400 inline-block"/>Failed</span><span class="font-bold text-red-400">{{ dailyStats[hoveredIdx].failed }}</span></div>
                  <div v-if="dailyStats[hoveredIdx].total>0" class="pt-1 border-t border-slate-700 flex justify-between">
                    <span class="text-slate-400">Rate</span>
                    <span class="font-bold text-emerald-400">{{ Math.round(dailyStats[hoveredIdx].succeeded/dailyStats[hoveredIdx].total*100) }}%</span>
                  </div>
                </div>
              </div>
            </Transition>

            <div v-if="!dailyStats.length && !statsLoading" class="absolute inset-0 flex items-center justify-center text-slate-400 text-sm">No data yet</div>
            <div v-if="statsLoading" class="absolute inset-0 flex items-center justify-center">
              <div class="w-5 h-5 border-2 border-blue-500/20 border-t-blue-500 rounded-full animate-spin"/>
            </div>
          </div>
        </div>

        <!-- Right col: Donut + Operational Health -->
        <div class="flex flex-col gap-4">

          <!-- Payments by Status donut -->
          <div class="bg-white rounded-2xl border border-slate-200 p-4 flex-1">
            <h2 class="font-semibold text-slate-800 text-sm mb-3">Payments by Status</h2>
            <div class="flex items-center gap-3">
              <svg width="80" height="80" viewBox="0 0 80 80" class="flex-shrink-0">
                <circle cx="40" cy="40" r="30" fill="none" stroke="#f8fafc" stroke-width="12"/>
                <circle v-for="seg in donutSegments" :key="seg.status"
                        cx="40" cy="40" r="30" fill="none" stroke-width="12"
                        :stroke="seg.color" :stroke-dasharray="seg.dasharray"
                        :transform="`rotate(${seg.rotation} 40 40)`"/>
                <text x="40" y="44" text-anchor="middle" font-size="12" font-weight="800" fill="#1e293b">
                  {{ metrics.todayTotalPayments }}
                </text>
              </svg>
              <div class="flex-1 space-y-1">
                <div v-for="seg in donutSegments.slice(0,6)" :key="seg.status"
                     class="flex items-center justify-between text-xs">
                  <div class="flex items-center gap-1.5 min-w-0">
                    <span class="w-2 h-2 rounded-full flex-shrink-0" :style="{background:seg.color}"/>
                    <span class="text-slate-500 truncate text-[11px]">{{ seg.status.replace(/_/g,' ') }}</span>
                  </div>
                  <span class="font-bold text-slate-700 flex-shrink-0 ml-1 text-[11px]">{{ seg.count }}</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Operational Health -->
          <div class="bg-white rounded-2xl border border-slate-200 p-4">
            <h2 class="font-semibold text-slate-800 text-sm mb-2.5">Operational Health</h2>
            <div class="space-y-0.5">
              <HealthItem to="/operations/failed-webhooks" icon="pi-send"
                          label="Dead-Letter Webhooks" :value="metrics.deadLetterWebhooks" :alert="metrics.deadLetterWebhooks>0"/>
              <HealthItem to="/disputes" icon="pi-shield"
                          label="Active Disputes" :value="metrics.activeDisputes" :alert="metrics.activeDisputes>0"/>
              <HealthItem to="/reconciliation" icon="pi-file-excel"
                          label="Recent Mismatches" :value="metrics.openReconciliationMismatches" :alert="metrics.openReconciliationMismatches>0"/>
              <HealthItem to="/payments?status=IN_PROGRESS" icon="pi-spinner"
                          label="Routing Pending" :value="metrics.processingPayments" :alert="false"/>
            </div>
            <p class="text-[10px] text-slate-400 mt-3 text-right">
              View all activity →
            </p>
          </div>
        </div>
      </div>

      <!-- ── Row 3: Today by status + Recent Activity ───────────────────────── -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">

        <!-- Today's by status -->
        <div class="bg-white rounded-2xl border border-slate-200 p-5">
          <div class="flex items-center justify-between mb-4">
            <h2 class="font-semibold text-slate-800 text-sm">Today's Payments by Status</h2>
            <RouterLink to="/payments" style="text-decoration:none"
                        class="text-xs text-blue-500 hover:text-blue-700 font-medium">View all →</RouterLink>
          </div>
          <div v-if="todayStatuses.length" class="space-y-3">
            <RouterLink v-for="s in todayStatuses" :key="s.status"
                        :to="`/payments?status=${s.status}`" style="text-decoration:none" class="block">
              <div class="flex items-center justify-between mb-1">
                <div class="flex items-center gap-2">
                  <span class="w-2 h-2 rounded-full flex-shrink-0" :style="{background:s.color}"/>
                  <span class="text-xs font-semibold text-slate-600">{{ s.status.replace(/_/g,' ') }}</span>
                </div>
                <div class="flex items-center gap-2">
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
            <RouterLink to="/payments" style="text-decoration:none"
                        class="text-xs text-blue-500 hover:text-blue-700 font-medium">View all →</RouterLink>
          </div>
          <div v-if="recentPayments.length" class="space-y-0.5">
            <RouterLink v-for="p in recentPayments" :key="p.id"
                        :to="`/payments/${p.id}`" style="text-decoration:none"
                        class="flex items-center gap-3 px-2 py-2 rounded-xl hover:bg-slate-50 transition-colors">
              <!-- Status icon -->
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
                <p class="text-xs font-semibold text-slate-700 truncate">{{ p.merchantOrderId }}</p>
                <p class="text-[11px] text-slate-400 mt-0.5">{{ p.shopName || '—' }}</p>
              </div>
              <div class="text-right flex-shrink-0">
                <p class="text-xs font-bold text-slate-800 font-mono">{{ (p.amount/100).toFixed(2) }} {{ p.currency }}</p>
                <p class="text-[11px] text-slate-400 mt-0.5">{{ fmtAgo(p.createdAt) }}</p>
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
import { metricsApi } from '@/api/metrics'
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
const hour      = new Date().getHours()
const greeting  = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'

// ── Sparklines from real dailyStats ──────────────────────────────────────────

const sparkTotal      = computed(() => dailyStats.value.map(d => d.total))
const sparkSucceeded  = computed(() => dailyStats.value.map(d => d.succeeded))
const sparkInProgress = computed(() => dailyStats.value.map(d => 0)) // no history for in-progress

// ── Chart points ──────────────────────────────────────────────────────────────

const SVG_W = 560, SVG_H = 115, PX = 24, PY = 8

interface ChartPt { x: number; totalY: number; succY: number; failY: number }

const chartPts = computed<ChartPt[]>(() => {
  const d = dailyStats.value
  if (!d.length) return []
  const maxVal = Math.max(...d.map(s => s.total), 1)
  const w = SVG_W - 2 * PX, h = SVG_H - 2 * PY
  return d.map((s, i) => ({
    x:      PX + (i / (d.length - 1)) * w,
    totalY: PY + (1 - s.total / maxVal) * h,
    succY:  PY + (1 - s.succeeded / maxVal) * h,
    failY:  PY + (1 - s.failed / maxVal) * h
  }))
})

function smooth(pts: {x:number,y:number}[], close=false): string {
  if (pts.length < 2) return ''
  const t = 0.3
  let d = `M ${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`
  for (let i = 0; i < pts.length-1; i++) {
    const p0=pts[Math.max(0,i-1)], p1=pts[i], p2=pts[i+1], p3=pts[Math.min(pts.length-1,i+2)]
    const cp1x=(p1.x+(p2.x-p0.x)*t).toFixed(1), cp1y=(p1.y+(p2.y-p0.y)*t).toFixed(1)
    const cp2x=(p2.x-(p3.x-p1.x)*t).toFixed(1), cp2y=(p2.y-(p3.y-p1.y)*t).toFixed(1)
    d += ` C ${cp1x},${cp1y} ${cp2x},${cp2y} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`
  }
  if (close) { const l=pts[pts.length-1],f=pts[0]; d+=` L ${l.x},${SVG_H+5} L ${f.x},${SVG_H+5} Z` }
  return d
}

const totalLinePath     = computed(() => smooth(chartPts.value.map(p=>({x:p.x,y:p.totalY}))))
const totalAreaPath     = computed(() => smooth(chartPts.value.map(p=>({x:p.x,y:p.totalY})),true))
const succeededLinePath = computed(() => smooth(chartPts.value.map(p=>({x:p.x,y:p.succY}))))
const failedLinePath    = computed(() => smooth(chartPts.value.map(p=>({x:p.x,y:p.failY}))))

// ── Tooltip ───────────────────────────────────────────────────────────────────

const hoveredIdx   = ref(-1)
const tooltipStyle = ref('')

function onChartMove(e: MouseEvent) {
  const el = e.currentTarget as HTMLElement
  const rect = el.getBoundingClientRect()
  const relX = e.clientX - rect.left
  const pts = chartPts.value
  if (!pts.length) return
  const idx = pts.reduce((best, pt, i) => {
    const xPx = (pt.x / SVG_W) * rect.width
    const dist = Math.abs(relX - xPx)
    return dist < best.dist ? {idx:i,dist} : best
  }, {idx:0, dist:Infinity}).idx
  hoveredIdx.value = idx
  const xPct = (pts[idx].x / SVG_W) * 100
  tooltipStyle.value = xPct < 50
    ? `top:0;left:${xPct+3}%`
    : `top:0;right:${100-xPct+3}%`
}

// ── Donut ─────────────────────────────────────────────────────────────────────

const COLORS: Record<string,string> = {
  SUCCEEDED:'#10b981',FAILED:'#ef4444',DECLINED:'#f97316',IN_PROGRESS:'#3b82f6',
  PENDING:'#f59e0b',CANCELLED:'#94a3b8',REFUNDED:'#8b5cf6',PARTIALLY_REFUNDED:'#a78bfa'
}
const CIRC = 2 * Math.PI * 30

const donutSegments = computed(() => {
  if (!metrics.value) return []
  const m = metrics.value.todayPaymentsByStatus
  const total = Object.values(m).reduce((a,b)=>a+b,0)
  if (!total) return []
  let rot = -90
  return Object.entries(m).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1])
    .map(([status,count]) => {
      const portion = (count/total)*CIRC
      const seg = {status,count,color:COLORS[status]??'#94a3b8',
        dasharray:`${portion.toFixed(2)} ${(CIRC-portion).toFixed(2)}`,rotation:rot}
      rot += (count/total)*360
      return seg
    })
})

const todayStatuses = computed(() => {
  if (!metrics.value) return []
  const m = metrics.value.todayPaymentsByStatus
  const total = Object.values(m).reduce((a,b)=>a+b,0)
  return Object.entries(m).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1])
    .map(([status,count])=>({status,count,pct:total>0?(count/total*100):0,color:COLORS[status]??'#94a3b8'}))
})

// ── Load ──────────────────────────────────────────────────────────────────────

async function load() {
  loading.value = true
  try {
    const [m, p] = await Promise.all([
      metricsApi.dashboard(),
      paymentApi.list({page:0,size:8}),
      notifStore.fetchCount()
    ])
    metrics.value        = m.data.data
    recentPayments.value = p.data.data.content
  } finally { loading.value = false }
}

async function loadStats() {
  statsLoading.value = true
  try {
    const {data} = await metricsApi.dailyStats(7)
    dailyStats.value = data.data
  } finally { statsLoading.value = false }
}

function dayLabel(dateStr: string) {
  const d = new Date(dateStr+'T12:00:00'), today = new Date()
  today.setHours(12,0,0,0)
  if (d.toDateString()===today.toDateString()) return 'Today'
  return d.toLocaleDateString('en-GB',{weekday:'short'})
}
function fullDate(dateStr: string) {
  return new Date(dateStr+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})
}
function fmtAgo(iso: string) {
  const diff = Math.floor((Date.now()-new Date(iso).getTime())/60000)
  if (diff<1) return 'just now'
  if (diff<60) return `${diff}m ago`
  const hh=Math.floor(diff/60)
  if (hh<24) return `${hh}h ago`
  return `${Math.floor(hh/24)}d ago`
}

onMounted(()=>{ load(); loadStats(); refreshTimer=window.setInterval(()=>{load();loadStats()},30_000) })
onUnmounted(()=>clearInterval(refreshTimer))

// ── Sparkline inline component ────────────────────────────────────────────────

const Sparkline = defineComponent({
  props: ['data','color'],
  setup(props) {
    return () => {
      const pts = (props.data as number[])
      if (!pts || !pts.length) return h('div',{class:'w-14 h-8'})
      const max = Math.max(...pts,1)
      const points = pts.map((v:number,i:number)=>`${i*(56/(pts.length-1))},${22-(v/max)*18}`).join(' ')
      return h('svg',{width:60,height:26,viewBox:'0 0 60 26',overflow:'visible'},[
        h('polyline',{points,fill:'none',stroke:props.color,'stroke-width':'2','stroke-linecap':'round','stroke-linejoin':'round',opacity:'0.8'})
      ])
    }
  }
})

// ── HealthItem ────────────────────────────────────────────────────────────────

const HealthItem = defineComponent({
  props:['to','icon','label','value','alert'],
  setup(props){
    return ()=>h(RouterLink,{to:props.to,style:'text-decoration:none',
      class:'flex items-center gap-2.5 py-1.5 hover:opacity-75 transition-opacity'},()=>[
      h('div',{class:`w-6 h-6 rounded-md flex items-center justify-center flex-shrink-0 ${props.alert?'bg-red-50':'bg-slate-50'}`},
        [h('i',{class:`pi ${props.icon} text-[10px] ${props.alert?'text-red-500':'text-slate-400'}`})]),
      h('span',{class:'flex-1 text-xs text-slate-600 truncate'},props.label),
      h('span',{class:`text-sm font-bold ${props.alert?'text-red-600':'text-slate-400'}`},props.value)
    ])
  }
})

// ── QuickCard ─────────────────────────────────────────────────────────────────

const QuickCard = defineComponent({
  props:['to','icon','label','count','color'],
  setup(props){
    const cls:Record<string,string>={
      blue:'from-blue-500 to-blue-600',emerald:'from-emerald-500 to-emerald-600',
      violet:'from-violet-500 to-violet-600',amber:'from-amber-500 to-amber-600'
    }
    return ()=>h(RouterLink,{to:props.to,style:'text-decoration:none',
      class:`bg-gradient-to-br ${cls[props.color]??cls.blue} rounded-2xl p-4 flex items-center justify-between hover:opacity-90 transition-opacity shadow-sm`},()=>[
      h('div',{class:'flex items-center gap-2.5'},[
        h('i',{class:`pi ${props.icon} text-white text-base`}),
        h('p',{class:'text-sm font-semibold text-white'},props.label)
      ]),
      props.count
        ?h('span',{class:'text-sm font-black text-white/90'},props.count)
        :h('i',{class:'pi pi-arrow-right text-xs text-white/60'})
    ])
  }
})
</script>

<style scoped>
.fade-enter-active,.fade-leave-active{transition:opacity .15s ease}
.fade-enter-from,.fade-leave-to{opacity:0}
</style>
