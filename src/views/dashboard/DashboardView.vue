<template>
  <div>
    <!-- Header -->
    <div class="flex items-center justify-between mb-8">
      <div>
        <h1 class="text-2xl font-bold text-slate-900 tracking-tight">Dashboard</h1>
        <p class="text-slate-500 text-sm mt-0.5">{{ greeting }}, Admin · {{ todayStr }}</p>
      </div>
      <div class="flex items-center gap-3">
        <span v-if="lastUpdated" class="text-xs text-slate-400 hidden sm:block">
          Updated {{ lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }}
        </span>
        <button @click="load" :disabled="loading"
                :class="['flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all',
                         loading
                           ? 'bg-blue-50 text-blue-400 cursor-not-allowed'
                           : 'bg-white border border-slate-200 text-slate-600 hover:border-blue-300 hover:text-blue-600 shadow-sm']">
          <i :class="['pi pi-refresh text-sm', loading && 'animate-spin']" />
          <span class="hidden sm:inline">{{ loading ? 'Refreshing…' : 'Refresh' }}</span>
        </button>
      </div>
    </div>

    <div v-if="loading && !metrics" class="flex justify-center py-20">
      <div class="flex flex-col items-center gap-3">
        <div class="w-10 h-10 border-2 border-blue-500/20 border-t-blue-500 rounded-full animate-spin" />
        <span class="text-slate-400 text-sm">Loading…</span>
      </div>
    </div>

    <template v-else-if="metrics">

      <!-- ── Row 1: KPI Cards ──────────────────────────────────────────────── -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5">

        <!-- Success Rate Donut -->
        <RouterLink to="/payments?status=SUCCEEDED"
                    class="stat-card flex items-center gap-4 group cursor-pointer hover:border-emerald-200 transition-colors">
          <div class="relative flex-shrink-0">
            <svg width="64" height="64" viewBox="0 0 64 64">
              <circle cx="32" cy="32" r="26" fill="none" stroke="#f0fdf4" stroke-width="8"/>
              <circle cx="32" cy="32" r="26" fill="none" stroke="#10b981" stroke-width="8"
                      stroke-dasharray="163.36"
                      :stroke-dashoffset="163.36 * (1 - metrics.todaySuccessRatePct / 100)"
                      stroke-linecap="round"
                      transform="rotate(-90 32 32)"
                      style="transition: stroke-dashoffset 1s ease"/>
            </svg>
            <span class="absolute inset-0 flex items-center justify-center text-xs font-bold text-emerald-700">
              {{ metrics.todaySuccessRatePct.toFixed(0) }}%
            </span>
          </div>
          <div>
            <p class="text-slate-500 text-xs font-medium">Success Rate</p>
            <p class="text-xl font-bold text-slate-900">Today</p>
            <p class="text-xs text-slate-400 mt-0.5">{{ metrics.todaySucceeded }} / {{ metrics.todayTotalPayments }}</p>
          </div>
          <i class="pi pi-arrow-up-right text-xs text-slate-300 group-hover:text-emerald-500 ml-auto transition-colors" />
        </RouterLink>

        <!-- Total Today -->
        <RouterLink to="/payments"
                    class="stat-card cursor-pointer hover:border-blue-200 transition-colors group">
          <div class="flex items-start justify-between mb-3">
            <div class="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center">
              <i class="pi pi-credit-card text-blue-600 text-base" />
            </div>
            <i class="pi pi-arrow-up-right text-xs text-slate-300 group-hover:text-blue-500 transition-colors" />
          </div>
          <p class="text-2xl font-bold text-slate-900">{{ metrics.todayTotalPayments }}</p>
          <p class="text-xs font-semibold text-slate-500 mt-1">Payments Today</p>
          <p class="text-xs text-slate-400">All statuses</p>
        </RouterLink>

        <!-- All-time -->
        <div class="stat-card">
          <div class="w-10 h-10 rounded-xl bg-violet-50 flex items-center justify-center mb-3">
            <i class="pi pi-database text-violet-600 text-base" />
          </div>
          <p class="text-2xl font-bold text-slate-900">{{ metrics.totalPaymentsAllTime.toLocaleString() }}</p>
          <p class="text-xs font-semibold text-slate-500 mt-1">All-Time Payments</p>
          <p class="text-xs text-slate-400">Lifetime total</p>
        </div>

        <!-- Processing -->
        <RouterLink to="/payments?status=IN_PROGRESS"
                    class="stat-card cursor-pointer group"
                    :class="metrics.processingPayments > 0 ? 'hover:border-amber-200' : 'hover:border-slate-200'">
          <div class="flex items-start justify-between mb-3">
            <div :class="['w-10 h-10 rounded-xl flex items-center justify-center',
                          metrics.processingPayments > 0 ? 'bg-amber-50' : 'bg-slate-50']">
              <i :class="['pi pi-spin pi-spinner text-base',
                          metrics.processingPayments > 0 ? 'text-amber-500' : 'text-slate-300']" />
            </div>
            <span v-if="metrics.processingPayments > 0"
                  class="flex h-2 w-2 mt-1">
              <span class="animate-ping absolute inline-flex h-2 w-2 rounded-full bg-amber-400 opacity-75"/>
              <span class="relative inline-flex rounded-full h-2 w-2 bg-amber-500"/>
            </span>
          </div>
          <p :class="['text-2xl font-bold', metrics.processingPayments > 0 ? 'text-amber-600' : 'text-slate-400']">
            {{ metrics.processingPayments }}
          </p>
          <p class="text-xs font-semibold text-slate-500 mt-1">In Progress</p>
          <p class="text-xs text-slate-400">Active right now</p>
        </RouterLink>
      </div>

      <!-- ── Row 2: Status Breakdown + Health ─────────────────────────────── -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-5">

        <!-- Status Distribution — clickable bars -->
        <div class="lg:col-span-2 card">
          <div class="card-header">
            <h2 class="font-semibold text-slate-800 text-sm">Today's Payments by Status</h2>
            <RouterLink to="/payments" class="text-xs text-blue-600 hover:text-blue-800 font-medium">
              View all →
            </RouterLink>
          </div>
          <div class="p-5">
            <div v-if="todayStatuses.length" class="space-y-3">
              <RouterLink
                v-for="s in todayStatuses" :key="s.status"
                :to="`/payments?status=${s.status}`"
                class="block group"
              >
                <div class="flex items-center justify-between mb-1.5">
                  <div class="flex items-center gap-2">
                    <div :class="['w-2 h-2 rounded-full flex-shrink-0', s.dot]" />
                    <span class="text-xs font-medium text-slate-600 group-hover:text-slate-900 transition-colors">
                      {{ s.status.replace(/_/g, ' ') }}
                    </span>
                  </div>
                  <div class="flex items-center gap-2">
                    <span class="text-xs font-bold text-slate-700">{{ s.count }}</span>
                    <span class="text-xs text-slate-400">{{ s.pct.toFixed(0) }}%</span>
                    <i class="pi pi-arrow-up-right text-xs text-slate-200 group-hover:text-slate-500 transition-colors" />
                  </div>
                </div>
                <div class="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div :class="['h-full rounded-full transition-all duration-700', s.bar]"
                       :style="{ width: s.pct + '%' }" />
                </div>
              </RouterLink>
            </div>
            <div v-else class="flex flex-col items-center py-8 text-slate-400">
              <i class="pi pi-sun text-3xl text-slate-200 mb-2" />
              <p class="text-sm">No payments yet today</p>
            </div>
          </div>
        </div>

        <!-- Operational Health -->
        <div class="card">
          <div class="card-header">
            <h2 class="font-semibold text-slate-800 text-sm">Operational Health</h2>
          </div>
          <div class="divide-y divide-slate-50">
            <RouterLink to="/notifications?filter=webhook"
                        class="flex items-center gap-3 p-4 hover:bg-slate-50 transition-colors group">
              <div :class="['w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0',
                             metrics.deadLetterWebhooks > 0 ? 'bg-red-50' : 'bg-slate-50']">
                <i :class="['pi pi-send text-sm',
                             metrics.deadLetterWebhooks > 0 ? 'text-red-500' : 'text-slate-300']" />
              </div>
              <div class="flex-1 min-w-0">
                <p class="text-sm font-medium text-slate-700 truncate">Dead-Letter Webhooks</p>
                <p class="text-xs text-slate-400">Max retries exceeded</p>
              </div>
              <span :class="['text-lg font-bold',
                              metrics.deadLetterWebhooks > 0 ? 'text-red-600' : 'text-slate-300']">
                {{ metrics.deadLetterWebhooks }}
              </span>
            </RouterLink>

            <RouterLink to="/disputes"
                        class="flex items-center gap-3 p-4 hover:bg-slate-50 transition-colors group">
              <div :class="['w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0',
                             metrics.activeDisputes > 0 ? 'bg-orange-50' : 'bg-slate-50']">
                <i :class="['pi pi-shield text-sm',
                             metrics.activeDisputes > 0 ? 'text-orange-500' : 'text-slate-300']" />
              </div>
              <div class="flex-1 min-w-0">
                <p class="text-sm font-medium text-slate-700 truncate">Active Disputes</p>
                <p class="text-xs text-slate-400">Requires attention</p>
              </div>
              <span :class="['text-lg font-bold',
                              metrics.activeDisputes > 0 ? 'text-orange-600' : 'text-slate-300']">
                {{ metrics.activeDisputes }}
              </span>
            </RouterLink>

            <RouterLink to="/reconciliation"
                        class="flex items-center gap-3 p-4 hover:bg-slate-50 transition-colors group">
              <div :class="['w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0',
                             metrics.openReconciliationMismatches > 0 ? 'bg-yellow-50' : 'bg-slate-50']">
                <i :class="['pi pi-file-excel text-sm',
                             metrics.openReconciliationMismatches > 0 ? 'text-yellow-500' : 'text-slate-300']" />
              </div>
              <div class="flex-1 min-w-0">
                <p class="text-sm font-medium text-slate-700 truncate">Recon Mismatches</p>
                <p class="text-xs text-slate-400">Unreviewed items</p>
              </div>
              <span :class="['text-lg font-bold',
                              metrics.openReconciliationMismatches > 0 ? 'text-yellow-600' : 'text-slate-300']">
                {{ metrics.openReconciliationMismatches }}
              </span>
            </RouterLink>

            <RouterLink to="/notifications"
                        class="flex items-center gap-3 p-4 hover:bg-slate-50 transition-colors group">
              <div class="w-9 h-9 rounded-xl bg-slate-50 flex items-center justify-center flex-shrink-0">
                <i class="pi pi-send text-slate-400 text-sm" />
              </div>
              <div class="flex-1 min-w-0">
                <p class="text-sm font-medium text-slate-700 truncate">Pending Webhooks</p>
                <p class="text-xs text-slate-400">Awaiting delivery</p>
              </div>
              <span class="text-lg font-bold text-slate-500">{{ metrics.pendingWebhooks }}</span>
            </RouterLink>
          </div>
        </div>
      </div>

      <!-- ── Row 3: Quick nav tiles ────────────────────────────────────────── -->
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <QuickNav to="/payments"      icon="pi-credit-card"  label="All Payments"  color="blue"   :count="metrics.totalPaymentsAllTime" />
        <QuickNav to="/settlements"   icon="pi-money-bill"   label="Settlements"   color="green"  count="" />
        <QuickNav to="/disputes"      icon="pi-shield"       label="Disputes"      color="orange" :count="metrics.activeDisputes" />
        <QuickNav to="/notifications" icon="pi-bell"         label="Notifications" color="violet" :count="notifStore.unreadCount" />
      </div>


    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, defineComponent, h } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { metricsApi } from '@/api/metrics'
import { useNotificationStore } from '@/stores/notifications'
import type { DashboardMetrics } from '@/types'

const router       = useRouter()
const notifStore   = useNotificationStore()
const metrics      = ref<DashboardMetrics | null>(null)
const loading      = ref(false)
const lastUpdated  = ref<Date | null>(null)
let   refreshTimer = 0

const todayStr = new Date().toLocaleDateString('en-US', { weekday:'long', year:'numeric', month:'long', day:'numeric' })
const hour     = new Date().getHours()
const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'

const STATUS_STYLES: Record<string, { dot: string; bar: string }> = {
  SUCCEEDED:          { dot: 'bg-emerald-500', bar: 'bg-emerald-500' },
  FAILED:             { dot: 'bg-red-500',     bar: 'bg-red-500'     },
  DECLINED:           { dot: 'bg-red-400',     bar: 'bg-red-400'     },
  IN_PROGRESS:        { dot: 'bg-blue-500',    bar: 'bg-blue-500'    },
  PENDING:            { dot: 'bg-amber-500',   bar: 'bg-amber-400'   },
  CREATED:            { dot: 'bg-slate-400',   bar: 'bg-slate-300'   },
  CANCELLED:          { dot: 'bg-slate-300',   bar: 'bg-slate-200'   },
  REFUNDED:           { dot: 'bg-violet-500',  bar: 'bg-violet-400'  },
  PARTIALLY_REFUNDED: { dot: 'bg-violet-400',  bar: 'bg-violet-300'  },
  AUTHORIZED:         { dot: 'bg-indigo-500',  bar: 'bg-indigo-400'  },
  EXPIRED:            { dot: 'bg-slate-300',   bar: 'bg-slate-200'   }
}

const todayStatuses = computed(() => {
  if (!metrics.value) return []
  const m = metrics.value.todayPaymentsByStatus
  const total = Object.values(m).reduce((a, b) => a + b, 0)
  return Object.entries(m)
    .filter(([, cnt]) => cnt > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([status, count]) => ({
      status,
      count,
      pct: total > 0 ? (count / total * 100) : 0,
      ...(STATUS_STYLES[status] ?? { dot: 'bg-slate-300', bar: 'bg-slate-200' })
    }))
})

async function load() {
  loading.value = true
  try {
    const [m] = await Promise.all([
      metricsApi.dashboard(),
      notifStore.fetchCount()
    ])
    metrics.value     = m.data.data
    lastUpdated.value = new Date()
  } finally { loading.value = false }
}

// Inline QuickNav tile component
const QuickNav = defineComponent({
  props: ['to', 'icon', 'label', 'color', 'count'],
  setup(props) {
    const colors: Record<string, string> = {
      blue:   'bg-blue-50 text-blue-600 border-blue-100 hover:border-blue-300 hover:bg-blue-50/80',
      green:  'bg-emerald-50 text-emerald-600 border-emerald-100 hover:border-emerald-300',
      orange: 'bg-orange-50 text-orange-600 border-orange-100 hover:border-orange-300',
      violet: 'bg-violet-50 text-violet-600 border-violet-100 hover:border-violet-300'
    }
    return () => h(RouterLink, { to: props.to, class: `rounded-xl border p-4 flex flex-col gap-2 transition-all cursor-pointer ${colors[props.color] ?? colors.blue}` }, () => [
      h('div', { class: 'flex items-center justify-between' }, [
        h('i', { class: `pi ${props.icon} text-lg` }),
        props.count !== '' && props.count !== undefined
          ? h('span', { class: 'text-sm font-bold' }, props.count)
          : null
      ]),
      h('p', { class: 'text-sm font-semibold' }, props.label)
    ])
  }
})

onMounted(() => {
  load()
  refreshTimer = window.setInterval(load, 30_000)
})

onUnmounted(() => clearInterval(refreshTimer))
</script>
