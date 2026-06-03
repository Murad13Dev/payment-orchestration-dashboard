<template>
  <div>
    <!-- Page header -->
    <div class="flex items-center justify-between mb-8">
      <div>
        <h1 class="text-2xl font-bold text-slate-900 tracking-tight">Dashboard</h1>
        <p class="text-slate-500 text-sm mt-0.5">{{ greeting }}, Admin · {{ todayStr }}</p>
      </div>
      <button @click="load" class="flex items-center gap-2 px-3 py-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors text-sm">
        <i :class="['pi pi-refresh text-sm', loading && 'animate-spin']" />
        Refresh
      </button>
    </div>

    <div v-if="loading && !metrics" class="flex justify-center py-20">
      <div class="flex flex-col items-center gap-3">
        <div class="w-10 h-10 border-2 border-blue-500/20 border-t-blue-500 rounded-full animate-spin" />
        <span class="text-slate-400 text-sm">Loading metrics…</span>
      </div>
    </div>

    <template v-else-if="metrics">
      <!-- Primary KPIs -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <KpiCard
          title="Today's Payments"
          :value="metrics.todayTotalPayments"
          :sub="`${metrics.todaySuccessRatePct.toFixed(1)}% success rate`"
          icon="pi-credit-card"
          gradient="from-blue-500 to-blue-600"
          text-color="text-blue-600"
          bg-color="bg-blue-50"
        />
        <KpiCard
          title="Succeeded Today"
          :value="metrics.todaySucceeded"
          :sub="`of ${metrics.todayTotalPayments} total`"
          icon="pi-check-circle"
          gradient="from-emerald-500 to-green-600"
          text-color="text-emerald-600"
          bg-color="bg-emerald-50"
        />
        <KpiCard
          title="All-Time Payments"
          :value="metrics.totalPaymentsAllTime.toLocaleString()"
          sub="Lifetime transactions"
          icon="pi-database"
          gradient="from-violet-500 to-purple-600"
          text-color="text-violet-600"
          bg-color="bg-violet-50"
        />
        <KpiCard
          title="Processing Now"
          :value="metrics.processingPayments"
          sub="Active in-flight"
          icon="pi-spinner"
          gradient="from-amber-500 to-orange-500"
          text-color="text-amber-600"
          bg-color="bg-amber-50"
          :pulse="metrics.processingPayments > 0"
        />
      </div>

      <!-- Operational health -->
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <AlertCard
          title="Pending Webhooks"
          :value="metrics.pendingWebhooks"
          icon="pi-send"
          :alert="metrics.pendingWebhooks > 5"
          detail="Awaiting delivery"
        />
        <AlertCard
          title="Dead-Letter Webhooks"
          :value="metrics.deadLetterWebhooks"
          icon="pi-exclamation-triangle"
          :alert="metrics.deadLetterWebhooks > 0"
          detail="Max retries exceeded"
        />
        <AlertCard
          title="Active Disputes"
          :value="metrics.activeDisputes"
          icon="pi-shield"
          :alert="metrics.activeDisputes > 0"
          detail="Requires attention"
        />
      </div>

      <!-- Today's breakdown + quick stats -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <!-- Payment status breakdown -->
        <div class="lg:col-span-2 card">
          <div class="card-header">
            <h2 class="font-semibold text-slate-800 text-sm">Today's Payments by Status</h2>
            <span class="text-xs text-slate-400">{{ todayStr }}</span>
          </div>
          <div class="p-6">
            <div v-if="Object.keys(metrics.todayPaymentsByStatus).length" class="flex flex-wrap gap-3">
              <div v-for="(count, status) in metrics.todayPaymentsByStatus" :key="status"
                   :class="['flex items-center gap-2.5 px-4 py-2.5 rounded-xl border transition-all',
                            statusStyle(status as string).bg, statusStyle(status as string).border]">
                <div :class="['w-2 h-2 rounded-full', statusStyle(status as string).dot]" />
                <span :class="['text-sm font-semibold', statusStyle(status as string).text]">{{ count }}</span>
                <span class="text-xs text-slate-500">{{ status }}</span>
              </div>
            </div>
            <div v-else class="flex flex-col items-center py-8 text-slate-400">
              <i class="pi pi-sun text-3xl mb-2 text-slate-300" />
              <p class="text-sm">No payments yet today</p>
            </div>
          </div>
        </div>

        <!-- Quick stats -->
        <div class="card">
          <div class="card-header">
            <h2 class="font-semibold text-slate-800 text-sm">Quick Overview</h2>
          </div>
          <div class="p-5 space-y-4">
            <QuickStat label="Recon Mismatches" :value="metrics.openReconciliationMismatches"
                       :alert="metrics.openReconciliationMismatches > 0" icon="pi-file-excel" />
            <QuickStat label="Dead Webhooks" :value="metrics.deadLetterWebhooks"
                       :alert="metrics.deadLetterWebhooks > 0" icon="pi-send" />
            <QuickStat label="Active Disputes" :value="metrics.activeDisputes"
                       :alert="metrics.activeDisputes > 0" icon="pi-shield" />
            <div class="pt-3 border-t border-slate-100 text-xs text-slate-400 text-center">
              Updated {{ new Date(metrics.generatedAt).toLocaleTimeString() }}
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, defineComponent, h } from 'vue'
import { metricsApi } from '@/api/metrics'
import type { DashboardMetrics } from '@/types'

const metrics = ref<DashboardMetrics | null>(null)
const loading = ref(false)

const todayStr = new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
const hour = new Date().getHours()
const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'

async function load() {
  loading.value = true
  try {
    const res = await metricsApi.dashboard()
    metrics.value = res.data.data
  } finally { loading.value = false }
}

function statusStyle(status: string) {
  const map: Record<string, any> = {
    SUCCEEDED:          { bg: 'bg-emerald-50', border: 'border-emerald-200', text: 'text-emerald-700', dot: 'bg-emerald-500' },
    FAILED:             { bg: 'bg-red-50',     border: 'border-red-200',     text: 'text-red-700',     dot: 'bg-red-500'     },
    DECLINED:           { bg: 'bg-red-50',     border: 'border-red-200',     text: 'text-red-700',     dot: 'bg-red-400'     },
    PENDING:            { bg: 'bg-amber-50',   border: 'border-amber-200',   text: 'text-amber-700',   dot: 'bg-amber-500'   },
    IN_PROGRESS:        { bg: 'bg-blue-50',    border: 'border-blue-200',    text: 'text-blue-700',    dot: 'bg-blue-500'    },
    CREATED:            { bg: 'bg-slate-50',   border: 'border-slate-200',   text: 'text-slate-600',   dot: 'bg-slate-400'   },
    CANCELLED:          { bg: 'bg-slate-50',   border: 'border-slate-200',   text: 'text-slate-500',   dot: 'bg-slate-300'   },
    REFUNDED:           { bg: 'bg-violet-50',  border: 'border-violet-200',  text: 'text-violet-700',  dot: 'bg-violet-500'  },
    PARTIALLY_REFUNDED: { bg: 'bg-violet-50',  border: 'border-violet-200',  text: 'text-violet-600',  dot: 'bg-violet-400'  }
  }
  return map[status] ?? { bg: 'bg-slate-50', border: 'border-slate-200', text: 'text-slate-600', dot: 'bg-slate-400' }
}

// Inline sub-components
const KpiCard = defineComponent({
  props: ['title', 'value', 'sub', 'icon', 'gradient', 'textColor', 'bgColor', 'pulse'],
  template: `
    <div class="stat-card">
      <div class="flex items-start justify-between mb-4">
        <div :class="['w-11 h-11 rounded-xl flex items-center justify-center', bgColor]">
          <i :class="['pi', icon, 'text-base', textColor]" />
        </div>
        <span v-if="pulse" class="flex h-2 w-2 mt-1">
          <span class="animate-ping absolute inline-flex h-2 w-2 rounded-full bg-amber-400 opacity-75" />
          <span class="relative inline-flex rounded-full h-2 w-2 bg-amber-500" />
        </span>
      </div>
      <p class="text-2xl font-bold text-slate-900 tracking-tight">{{ value }}</p>
      <p class="text-xs font-semibold text-slate-500 mt-1">{{ title }}</p>
      <p class="text-xs text-slate-400 mt-0.5">{{ sub }}</p>
    </div>`
})

const AlertCard = defineComponent({
  props: ['title', 'value', 'icon', 'alert', 'detail'],
  template: `
    <div :class="['card p-5 transition-all', alert && value > 0 ? 'border-red-200 bg-red-50/50' : '']">
      <div class="flex items-center justify-between mb-3">
        <span :class="['text-xs font-semibold uppercase tracking-wide', alert && value > 0 ? 'text-red-500' : 'text-slate-400']">{{ title }}</span>
        <i :class="['pi text-sm', icon, alert && value > 0 ? 'text-red-400' : 'text-slate-300']" />
      </div>
      <p :class="['text-3xl font-bold tracking-tight', alert && value > 0 ? 'text-red-600' : 'text-slate-800']">{{ value }}</p>
      <p class="text-xs text-slate-400 mt-1">{{ detail }}</p>
    </div>`
})

const QuickStat = defineComponent({
  props: ['label', 'value', 'alert', 'icon'],
  template: `
    <div class="flex items-center justify-between">
      <div class="flex items-center gap-2.5">
        <div :class="['w-7 h-7 rounded-lg flex items-center justify-center', alert && value > 0 ? 'bg-red-100' : 'bg-slate-100']">
          <i :class="['pi text-xs', icon, alert && value > 0 ? 'text-red-500' : 'text-slate-400']" />
        </div>
        <span class="text-sm text-slate-600">{{ label }}</span>
      </div>
      <span :class="['text-sm font-bold', alert && value > 0 ? 'text-red-600' : 'text-slate-700']">{{ value }}</span>
    </div>`
})

onMounted(() => load())
</script>
