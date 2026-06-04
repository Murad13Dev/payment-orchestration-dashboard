<template>
  <div class="space-y-4">

    <!-- ── Header ──────────────────────────────────────────────────────── -->
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-2xl font-bold text-slate-800">Dashboard</h1>
        <p class="text-slate-400 text-sm mt-0.5">{{ greeting }} · {{ todayStr }}</p>
      </div>
      <button @click="load" :disabled="loading"
              class="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-500 hover:border-blue-300 hover:text-blue-600 transition-all">
        <i :class="['pi pi-refresh text-xs', loading && 'animate-spin']" />
        Refresh
      </button>
    </div>

    <template v-if="metrics">

      <!-- ── Row 1: 4 stat cards ────────────────────────────────────────── -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">

        <!-- TODAY — circular arc gauge -->
        <div class="bg-white rounded-2xl border border-slate-200 p-5">
          <p class="text-xs text-slate-400 font-medium mb-3">Today</p>
          <div class="flex flex-col items-center">
            <!-- Arc gauge SVG -->
            <div class="relative" style="width:88px;height:88px">
              <svg width="88" height="88" viewBox="0 0 88 88">
                <!-- Track -->
                <circle cx="44" cy="44" r="36" fill="none"
                        stroke="#e2e8f0" stroke-width="8" stroke-linecap="round"
                        stroke-dasharray="226.2" stroke-dashoffset="0"/>
                <!-- Fill arc -->
                <circle cx="44" cy="44" r="36" fill="none"
                        stroke="#3b82f6" stroke-width="8" stroke-linecap="round"
                        :stroke-dasharray="`${226.2 * metrics.todaySuccessRatePct / 100} 226.2`"
                        stroke-dashoffset="56.55"
                        transform="rotate(-90 44 44)"
                        style="transition:stroke-dasharray 1.2s ease"/>
                <!-- Center text -->
                <text x="44" y="40" text-anchor="middle" font-size="16" font-weight="800" fill="#1e293b">
                  {{ metrics.todaySuccessRatePct.toFixed(0) }}%
                </text>
                <text x="44" y="56" text-anchor="middle" font-size="9" fill="#94a3b8">Succeeded</text>
              </svg>
            </div>
            <p class="text-sm font-semibold text-slate-700 mt-2">
              {{ metrics.todayTotalPayments }} payments
            </p>
          </div>
        </div>

        <!-- PAYMENT TODAY -->
        <div class="bg-white rounded-2xl border border-slate-200 p-5">
          <div class="flex items-start justify-between mb-2">
            <p class="text-xs text-slate-400 font-medium">Payment Today</p>
            <!-- Sparkline (real 7-day total) -->
            <svg v-if="sparkTotal.length" width="56" height="28" viewBox="0 0 56 28" overflow="visible">
              <defs>
                <linearGradient id="sp1" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#3b82f6" stop-opacity="0.2"/>
                  <stop offset="100%" stop-color="#3b82f6" stop-opacity="0"/>
                </linearGradient>
              </defs>
              <path :d="sparkAreaPath(sparkTotal, 56, 24)" fill="url(#sp1)"/>
              <polyline :points="sparkPoints(sparkTotal, 56, 24)"
                        fill="none" stroke="#3b82f6" stroke-width="2"
                        stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>
          <p class="text-3xl font-black text-slate-800 leading-none">
            {{ metrics.todayTotalPayments }}
          </p>
          <p class="text-xs text-slate-400 mt-2">All statuses today</p>
        </div>

        <!-- ALL TIME PAYMENTS -->
        <div class="bg-white rounded-2xl border border-slate-200 p-5">
          <div class="flex items-start justify-between mb-2">
            <p class="text-xs text-slate-400 font-medium">All Time Payments</p>
            <!-- Sparkline (real 7-day succeeded) -->
            <svg v-if="sparkSucceeded.length" width="56" height="28" viewBox="0 0 56 28" overflow="visible">
              <defs>
                <linearGradient id="sp2" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#10b981" stop-opacity="0.2"/>
                  <stop offset="100%" stop-color="#10b981" stop-opacity="0"/>
                </linearGradient>
              </defs>
              <path :d="sparkAreaPath(sparkSucceeded, 56, 24)" fill="url(#sp2)"/>
              <polyline :points="sparkPoints(sparkSucceeded, 56, 24)"
                        fill="none" stroke="#10b981" stroke-width="2"
                        stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>
          <p class="text-3xl font-black text-slate-800 leading-none">
            {{ metrics.totalPaymentsAllTime.toLocaleString() }}
          </p>
          <p class="text-xs text-slate-400 mt-2">Total lifetime</p>
        </div>

        <!-- IN PROGRESS -->
        <div class="bg-white rounded-2xl border border-slate-200 p-5">
          <div class="flex items-start justify-between mb-2">
            <p class="text-xs text-slate-400 font-medium">In Progress</p>
            <!-- Flat sparkline (no historical data — show current only) -->
            <svg width="56" height="28" viewBox="0 0 56 28">
              <line x1="0" y1="20" x2="56" y2="20" stroke="#e2e8f0" stroke-width="2" stroke-linecap="round"/>
              <circle v-if="metrics.processingPayments > 0" cx="56" cy="20" r="3" fill="#f59e0b"/>
            </svg>
          </div>
          <p class="text-3xl font-black leading-none"
             :class="metrics.processingPayments > 0 ? 'text-amber-500' : 'text-slate-300'">
            {{ metrics.processingPayments }}
          </p>
          <p class="text-xs mt-2" :class="metrics.processingPayments > 0 ? 'text-amber-500' : 'text-slate-400'">
            {{ metrics.processingPayments > 0 ? 'Processing now' : 'None active' }}
          </p>
        </div>
      </div>

      <!-- ── Row 2: Chart (2/3) + Donut+Health (1/3) ─────────────────────── -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">

        <!-- Payments Over Time — 2/3 width -->
        <div class="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5">
          <div class="flex items-center justify-between mb-4">
            <h2 class="font-semibold text-slate-800 text-sm">Payments Over Time</h2>
            <div class="flex items-center gap-4 text-xs">
              <span class="flex items-center gap-1.5 text-slate-400">
                <span class="w-2 h-2 rounded-full bg-blue-500 inline-block"/>Total
              </span>
              <span class="flex items-center gap-1.5 text-slate-400">
                <span class="w-2 h-2 rounded-full bg-emerald-500 inline-block"/>Succeeded
              </span>
            </div>
          </div>

          <!-- Chart area -->
          <div class="relative" style="height:170px"
               @mousemove="onChartMove" @mouseleave="hoveredIdx=-1">

            <svg v-if="dailyStats.length"
                 viewBox="0 0 560 130" preserveAspectRatio="none"
                 class="absolute inset-0 w-full" style="height:130px;overflow:visible">
              <defs>
                <linearGradient id="cg" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#3b82f6" stop-opacity="0.12"/>
                  <stop offset="100%" stop-color="#3b82f6" stop-opacity="0"/>
                </linearGradient>
              </defs>
              <!-- Grid lines -->
              <line v-for="i in 4" :key="i" x1="20" :y1="i*27" x2="540" :y2="i*27"
                    stroke="#f1f5f9" stroke-width="1"/>
              <!-- Area -->
              <path :d="areaPath" fill="url(#cg)"/>
              <!-- Total line -->
              <path :d="totalPath" fill="none" stroke="#3b82f6" stroke-width="2.5"
                    stroke-linecap="round" stroke-linejoin="round"/>
              <!-- Succeeded line -->
              <path :d="succPath" fill="none" stroke="#10b981" stroke-width="1.5"
                    stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="4 2"/>
              <!-- Hover highlight -->
              <rect v-if="hoveredIdx>=0"
                    :x="cPts[hoveredIdx].x-20" y="0" width="40" height="130"
                    fill="#f8fafc" rx="4" opacity="0.8"/>
              <!-- Dots on total line -->
              <g v-for="(pt,i) in cPts" :key="i">
                <circle :cx="pt.x" :cy="pt.ty" :r="hoveredIdx===i ? 5 : 3.5"
                        fill="white" :stroke="hoveredIdx===i?'#3b82f6':'#93c5fd'"
                        :stroke-width="hoveredIdx===i ? 2.5 : 2"
                        style="transition:r .1s"/>
              </g>
            </svg>

            <!-- X labels -->
            <div v-if="dailyStats.length"
                 class="absolute bottom-0 left-0 right-0 flex justify-between px-4">
              <span v-for="(d,i) in dailyStats" :key="i"
                    :class="['text-[11px] font-medium leading-none',
                      i===hoveredIdx ? 'text-blue-600 font-bold' :
                      i===dailyStats.length-1 ? 'text-blue-500 font-semibold' : 'text-slate-400']">
                {{ dayLabel(d.date) }}
              </span>
            </div>

            <!-- Tooltip -->
            <Transition name="fade">
              <div v-if="hoveredIdx>=0 && cPts.length"
                   class="absolute bg-slate-800 text-white rounded-xl px-3 py-2.5 shadow-xl z-20 pointer-events-none"
                   :style="tooltipPos">
                <p class="text-[10px] text-slate-300 font-bold uppercase tracking-wider mb-1.5">
                  {{ fullDate(dailyStats[hoveredIdx].date) }}
                </p>
                <div class="space-y-1 text-xs">
                  <div class="flex justify-between gap-4">
                    <span class="flex items-center gap-1.5 text-slate-300">
                      <span class="w-1.5 h-1.5 rounded-full bg-blue-400 inline-block"/>Total
                    </span>
                    <span class="font-bold">{{ dailyStats[hoveredIdx].total }}</span>
                  </div>
                  <div class="flex justify-between gap-4">
                    <span class="flex items-center gap-1.5 text-slate-300">
                      <span class="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block"/>Succeeded
                    </span>
                    <span class="font-bold text-emerald-400">{{ dailyStats[hoveredIdx].succeeded }}</span>
                  </div>
                  <div class="flex justify-between gap-4">
                    <span class="flex items-center gap-1.5 text-slate-300">
                      <span class="w-1.5 h-1.5 rounded-full bg-red-400 inline-block"/>Failed
                    </span>
                    <span class="font-bold text-red-400">{{ dailyStats[hoveredIdx].failed }}</span>
                  </div>
                  <div v-if="dailyStats[hoveredIdx].total>0"
                       class="pt-1 border-t border-slate-700 flex justify-between">
                    <span class="text-slate-400">Rate</span>
                    <span class="font-bold text-emerald-400">
                      {{ Math.round(dailyStats[hoveredIdx].succeeded/dailyStats[hoveredIdx].total*100) }}%
                    </span>
                  </div>
                </div>
              </div>
            </Transition>

            <div v-if="!dailyStats.length && !statsLoading"
                 class="absolute inset-0 flex items-center justify-center text-slate-400 text-sm">
              No data yet
            </div>
            <div v-if="statsLoading"
                 class="absolute inset-0 flex items-center justify-center">
              <div class="w-5 h-5 border-2 border-blue-200 border-t-blue-500 rounded-full animate-spin"/>
            </div>
          </div>
        </div>

        <!-- Right col: Donut + Operational Health -->
        <div class="flex flex-col gap-4">

          <!-- Payments by Status donut -->
          <div class="bg-white rounded-2xl border border-slate-200 p-4 flex-1">
            <h2 class="font-semibold text-slate-800 text-sm mb-3">Payments by Status</h2>
            <div class="flex items-center gap-3">
              <!-- Donut -->
              <svg width="76" height="76" viewBox="0 0 76 76" class="flex-shrink-0">
                <circle cx="38" cy="38" r="28" fill="none" stroke="#f1f5f9" stroke-width="11"/>
                <circle v-for="seg in donut" :key="seg.status"
                        cx="38" cy="38" r="28" fill="none" stroke-width="11"
                        :stroke="seg.color"
                        :stroke-dasharray="seg.da"
                        :transform="`rotate(${seg.rot} 38 38)`"/>
                <text x="38" y="42" text-anchor="middle" font-size="11" font-weight="800" fill="#1e293b">
                  {{ metrics.todayTotalPayments }}
                </text>
              </svg>
              <!-- Legend -->
              <div class="flex-1 space-y-1">
                <div v-for="seg in donut.slice(0,6)" :key="seg.status"
                     class="flex items-center justify-between text-[11px]">
                  <div class="flex items-center gap-1.5 min-w-0">
                    <span class="w-2 h-2 rounded-full flex-shrink-0" :style="{background:seg.color}"/>
                    <span class="text-slate-500 truncate">{{ seg.status.replace(/_/g,' ') }}</span>
                  </div>
                  <div class="flex items-center gap-1.5 flex-shrink-0 ml-1">
                    <span class="font-bold text-slate-700">{{ seg.count }}</span>
                    <span class="text-slate-400">({{ seg.pct }}%)</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Operational Health -->
          <div class="bg-white rounded-2xl border border-slate-200 p-4">
            <div class="flex items-center justify-between mb-2.5">
              <h2 class="font-semibold text-slate-800 text-sm">Operational Health</h2>
            </div>
            <div class="space-y-0.5">
              <HealthRow to="/operations/failed-webhooks"
                         icon="pi-send" iconBg="bg-red-100" iconColor="text-red-500"
                         label="Dead-Letter Webhooks"
                         :value="metrics.deadLetterWebhooks"
                         :alert="metrics.deadLetterWebhooks > 0"/>
              <HealthRow to="/disputes"
                         icon="pi-shield" iconBg="bg-orange-100" iconColor="text-orange-500"
                         label="Active Disputes"
                         :value="metrics.activeDisputes"
                         :alert="metrics.activeDisputes > 0"/>
              <HealthRow to="/reconciliation"
                         icon="pi-file-excel" iconBg="bg-amber-100" iconColor="text-amber-500"
                         label="Recent Mismatches"
                         :value="metrics.openReconciliationMismatches"
                         :alert="metrics.openReconciliationMismatches > 0"/>
              <HealthRow to="/payments?status=IN_PROGRESS"
                         icon="pi-spinner" iconBg="bg-slate-100" iconColor="text-slate-400"
                         label="Routing Pending"
                         :value="metrics.processingPayments"
                         :alert="false"/>
            </div>
            <p class="text-[10px] text-slate-400 mt-3 text-right">View all activity →</p>
          </div>
        </div>
      </div>

      <!-- ── Row 3: Today's by Status + Recent Activity ──────────────────── -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">

        <!-- Today's by status -->
        <div class="bg-white rounded-2xl border border-slate-200 p-5">
          <div class="flex items-center justify-between mb-4">
            <h2 class="font-semibold text-slate-800 text-sm">Today's Payments by Status</h2>
            <RouterLink to="/payments" style="text-decoration:none"
                        class="text-xs text-blue-500 hover:text-blue-700 font-medium">
              View all →
            </RouterLink>
          </div>
          <div v-if="todayStatuses.length" class="space-y-3">
            <RouterLink v-for="s in todayStatuses" :key="s.status"
                        :to="`/payments?status=${s.status}`"
                        style="text-decoration:none" class="block group">
              <div class="flex items-center justify-between mb-1.5">
                <div class="flex items-center gap-2">
                  <span class="w-2 h-2 rounded-full flex-shrink-0" :style="{background:s.color}"/>
                  <span class="text-xs font-semibold" :style="{color:s.color}">
                    {{ s.status.replace(/_/g,' ') }}
                  </span>
                </div>
                <div class="flex items-center gap-2">
                  <span class="text-xs font-bold text-slate-800">{{ s.count }}</span>
                  <span class="text-[11px] text-slate-400 w-8 text-right">{{ s.pct.toFixed(0) }}%</span>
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
                        class="text-xs text-blue-500 hover:text-blue-700 font-medium">
              View all →
            </RouterLink>
          </div>
          <div v-if="recentPayments.length" class="space-y-0.5">
            <RouterLink v-for="p in recentPayments" :key="p.id"
                        :to="`/payments/${p.id}`" style="text-decoration:none"
                        class="flex items-center gap-3 px-2 py-2 rounded-xl hover:bg-slate-50 transition-colors">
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
                <p class="text-xs font-bold text-slate-800 font-mono">
                  {{ (p.amount/100).toFixed(2) }} {{ p.currency }}
                </p>
                <p class="text-[11px] text-slate-400 mt-0.5">{{ fmtAgo(p.createdAt) }}</p>
              </div>
            </RouterLink>
          </div>
          <div v-else class="py-8 text-center text-slate-400 text-sm">No recent activity</div>
        </div>
      </div>

      <!-- ── Row 4: Quick nav ──────────────────────────────────────────────── -->
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <QuickCard to="/payments"      icon="pi-credit-card" label="All Payments"
                   :count="metrics.totalPaymentsAllTime.toLocaleString()" color="blue"/>
        <QuickCard to="/settlements"   icon="pi-money-bill"  label="Settlements"  count="" color="emerald"/>
        <QuickCard to="/reports"       icon="pi-chart-bar"   label="Finance"      count="" color="violet"/>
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

const todayStr = new Date().toLocaleDateString('en-US', { weekday:'long', year:'numeric', month:'long', day:'numeric' })
const hour     = new Date().getHours()
const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'

// ── Real sparklines from dailyStats ──────────────────────────────────────────

const sparkTotal     = computed(() => dailyStats.value.map(d => d.total))
const sparkSucceeded = computed(() => dailyStats.value.map(d => d.succeeded))

// ── Sparkline helpers ─────────────────────────────────────────────────────────

function sparkPoints(vals: number[], w: number, h: number): string {
  if (!vals.length) return ''
  const max = Math.max(...vals, 1)
  const step = w / (vals.length - 1)
  return vals.map((v,i) => `${(i*step).toFixed(1)},${(h-(v/max)*h).toFixed(1)}`).join(' ')
}

function sparkAreaPath(vals: number[], w: number, h: number): string {
  if (vals.length < 2) return ''
  const max = Math.max(...vals, 1)
  const step = w / (vals.length - 1)
  const pts  = vals.map((v,i) => `${(i*step).toFixed(1)},${(h-(v/max)*h).toFixed(1)}`)
  return `M ${pts.join(' L ')} L ${w},${h} L 0,${h} Z`
}

// ── Chart ─────────────────────────────────────────────────────────────────────

const W = 560, H = 115, PX = 20, PY = 8

interface CPt { x:number; ty:number; sy:number; fy:number }

const cPts = computed<CPt[]>(() => {
  const d = dailyStats.value
  if (!d.length) return []
  const max = Math.max(...d.map(s => s.total), 1)
  const w = W-2*PX, h = H-2*PY
  return d.map((s,i)=>({
    x:  PX + (i/(d.length-1))*w,
    ty: PY + (1-s.total/max)*h,
    sy: PY + (1-s.succeeded/max)*h,
    fy: PY + (1-s.failed/max)*h
  }))
})

function bezier(pts:{x:number,y:number}[], close=false):string {
  if (pts.length < 2) return ''
  const t=0.28
  let d=`M ${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`
  for (let i=0;i<pts.length-1;i++){
    const p0=pts[Math.max(0,i-1)],p1=pts[i],p2=pts[i+1],p3=pts[Math.min(pts.length-1,i+2)]
    d+=` C ${(p1.x+(p2.x-p0.x)*t).toFixed(1)},${(p1.y+(p2.y-p0.y)*t).toFixed(1)} ${(p2.x-(p3.x-p1.x)*t).toFixed(1)},${(p2.y-(p3.y-p1.y)*t).toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`
  }
  if(close){const l=pts[pts.length-1],f=pts[0];d+=` L ${l.x},${H+5} L ${f.x},${H+5} Z`}
  return d
}

const totalPath = computed(()=>bezier(cPts.value.map(p=>({x:p.x,y:p.ty}))))
const succPath  = computed(()=>bezier(cPts.value.map(p=>({x:p.x,y:p.sy}))))
const areaPath  = computed(()=>bezier(cPts.value.map(p=>({x:p.x,y:p.ty})),true))

// ── Tooltip ───────────────────────────────────────────────────────────────────

const hoveredIdx = ref(-1)
const tooltipPos = ref('')

function onChartMove(e:MouseEvent) {
  const el=e.currentTarget as HTMLElement
  const rect=el.getBoundingClientRect()
  const relX=e.clientX-rect.left
  const pts=cPts.value
  if(!pts.length) return
  const idx=pts.reduce((b,pt,i)=>{
    const xpx=(pt.x/W)*rect.width
    const dist=Math.abs(relX-xpx)
    return dist<b.dist?{idx:i,dist}:b
  },{idx:0,dist:Infinity}).idx
  hoveredIdx.value=idx
  const xpct=(pts[idx].x/W)*100
  tooltipPos.value=xpct<50?`top:4px;left:${xpct+3}%`:`top:4px;right:${100-xpct+3}%`
}

// ── Donut ─────────────────────────────────────────────────────────────────────

const COLORS:Record<string,string>={
  SUCCEEDED:'#10b981',FAILED:'#ef4444',DECLINED:'#f97316',IN_PROGRESS:'#3b82f6',
  PENDING:'#f59e0b',CANCELLED:'#94a3b8',REFUNDED:'#8b5cf6',PARTIALLY_REFUNDED:'#a78bfa'
}
const CIRC=2*Math.PI*28

const donut=computed(()=>{
  if(!metrics.value) return []
  const m=metrics.value.todayPaymentsByStatus
  const total=Object.values(m).reduce((a,b)=>a+b,0)
  if(!total) return []
  let rot=-90
  return Object.entries(m).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1])
    .map(([status,count])=>{
      const portion=(count/total)*CIRC
      const seg={status,count,pct:Math.round(count/total*100),color:COLORS[status]??'#94a3b8',
        da:`${portion.toFixed(2)} ${(CIRC-portion).toFixed(2)}`,rot}
      rot+=(count/total)*360
      return seg
    })
})

const todayStatuses=computed(()=>{
  if(!metrics.value) return []
  const m=metrics.value.todayPaymentsByStatus
  const total=Object.values(m).reduce((a,b)=>a+b,0)
  return Object.entries(m).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1])
    .map(([status,count])=>({status,count,pct:total>0?(count/total*100):0,color:COLORS[status]??'#94a3b8'}))
})

// ── Load ──────────────────────────────────────────────────────────────────────

async function load(){
  loading.value=true
  try{
    const [m,p]=await Promise.all([metricsApi.dashboard(),paymentApi.list({page:0,size:8}),notifStore.fetchCount()])
    metrics.value=m.data.data
    recentPayments.value=p.data.data.content
  }finally{loading.value=false}
}

async function loadStats(){
  statsLoading.value=true
  try{const{data}=await metricsApi.dailyStats(7);dailyStats.value=data.data}
  finally{statsLoading.value=false}
}

function dayLabel(ds:string){
  const d=new Date(ds+'T12:00:00'),t=new Date()
  t.setHours(12,0,0,0)
  if(d.toDateString()===t.toDateString()) return 'Today'
  return d.toLocaleDateString('en-GB',{weekday:'short'})
}
function fullDate(ds:string){
  return new Date(ds+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})
}
function fmtAgo(iso:string){
  const diff=Math.floor((Date.now()-new Date(iso).getTime())/60000)
  if(diff<1) return 'just now'
  if(diff<60) return `${diff}m ago`
  const hh=Math.floor(diff/60)
  if(hh<24) return `${hh}h ago`
  return `${Math.floor(hh/24)}d ago`
}

onMounted(()=>{load();loadStats();refreshTimer=window.setInterval(()=>{load();loadStats()},30000)})
onUnmounted(()=>clearInterval(refreshTimer))

// ── HealthRow component ───────────────────────────────────────────────────────

const HealthRow = defineComponent({
  props:['to','icon','iconBg','iconColor','label','value','alert'],
  setup(props){
    return ()=>h(RouterLink,{to:props.to,style:'text-decoration:none',
      class:'flex items-center gap-2.5 py-2 hover:opacity-80 transition-opacity'},()=>[
      h('div',{class:`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${props.iconBg}`},
        [h('i',{class:`pi ${props.icon} text-xs ${props.iconColor}`})]),
      h('span',{class:'flex-1 text-xs text-slate-600 truncate underline decoration-slate-300 hover:decoration-slate-500'},props.label),
      h('span',{class:`text-sm font-bold ml-2 ${props.alert?'text-red-500':'text-slate-400'}`},props.value)
    ])
  }
})

// ── QuickCard component ───────────────────────────────────────────────────────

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
