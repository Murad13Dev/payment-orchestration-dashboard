<template>
  <div>
    <h1 class="text-2xl font-bold text-slate-800 mb-6">Dashboard</h1>

    <div v-if="loading" class="flex justify-center py-16">
      <ProgressSpinner />
    </div>

    <template v-else-if="metrics">
      <!-- KPI cards -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <KpiCard title="Today's Payments" :value="metrics.todayTotalPayments" icon="pi-credit-card" color="blue" />
        <KpiCard title="Succeeded Today" :value="metrics.todaySucceeded" icon="pi-check-circle" color="green" />
        <KpiCard title="Success Rate" :value="`${metrics.todaySuccessRatePct.toFixed(1)}%`" icon="pi-chart-line" color="indigo" />
        <KpiCard title="All-Time Payments" :value="metrics.totalPaymentsAllTime" icon="pi-database" color="slate" />
      </div>

      <!-- Operational health -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <AlertCard title="Processing" :value="metrics.processingPayments" icon="pi-spin pi-spinner" :alert="metrics.processingPayments > 0" />
        <AlertCard title="Pending Webhooks" :value="metrics.pendingWebhooks" icon="pi-send" :alert="metrics.pendingWebhooks > 5" />
        <AlertCard title="Dead-Letter Webhooks" :value="metrics.deadLetterWebhooks" icon="pi-exclamation-triangle" :alert="metrics.deadLetterWebhooks > 0" />
        <AlertCard title="Active Disputes" :value="metrics.activeDisputes" icon="pi-shield" :alert="metrics.activeDisputes > 0" />
      </div>

      <!-- Today's breakdown -->
      <div class="bg-white rounded-xl border border-slate-200 p-6">
        <h2 class="text-base font-semibold text-slate-700 mb-4">Today's Payments by Status</h2>
        <div class="flex flex-wrap gap-3">
          <div v-for="(count, status) in metrics.todayPaymentsByStatus" :key="status"
               class="flex items-center gap-2 px-3 py-1.5 rounded-full border text-sm">
            <Tag :value="status" :severity="statusSeverity(status)" />
            <span class="font-semibold text-slate-700">{{ count }}</span>
          </div>
          <div v-if="!Object.keys(metrics.todayPaymentsByStatus).length"
               class="text-slate-400 text-sm">No payments today yet</div>
        </div>
      </div>

      <p class="text-xs text-slate-400 mt-3 text-right">Generated: {{ new Date(metrics.generatedAt).toLocaleString() }}</p>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { metricsApi } from '@/api/metrics'
import type { DashboardMetrics } from '@/types'
import ProgressSpinner from 'primevue/progressspinner'
import Tag from 'primevue/tag'

const metrics = ref<DashboardMetrics | null>(null)
const loading = ref(true)

onMounted(async () => {
  try {
    const res = await metricsApi.dashboard()
    metrics.value = res.data.data
  } finally {
    loading.value = false
  }
})

function statusSeverity(status: string) {
  const map: Record<string, string> = {
    SUCCEEDED: 'success', FAILED: 'danger', DECLINED: 'danger',
    PENDING: 'warn', IN_PROGRESS: 'warn', CREATED: 'info',
    CANCELLED: 'secondary', EXPIRED: 'secondary'
  }
  return map[status] ?? 'info'
}

// Inline sub-components
const KpiCard = {
  props: ['title', 'value', 'icon', 'color'],
  template: `
    <div class="bg-white rounded-xl border border-slate-200 p-5">
      <div class="flex items-center justify-between">
        <div>
          <p class="text-xs text-slate-500 font-medium">{{ title }}</p>
          <p class="text-2xl font-bold text-slate-800 mt-1">{{ value }}</p>
        </div>
        <div :class="['w-10 h-10 rounded-full flex items-center justify-center', \`bg-\${color}-100\`]">
          <i :class="['pi', icon, \`text-\${color}-600\`]" />
        </div>
      </div>
    </div>`
}

const AlertCard = {
  props: ['title', 'value', 'icon', 'alert'],
  template: `
    <div :class="['rounded-xl border p-5', alert && value > 0 ? 'bg-red-50 border-red-200' : 'bg-white border-slate-200']">
      <div class="flex items-center justify-between">
        <div>
          <p class="text-xs text-slate-500 font-medium">{{ title }}</p>
          <p :class="['text-2xl font-bold mt-1', alert && value > 0 ? 'text-red-600' : 'text-slate-800']">{{ value }}</p>
        </div>
        <i :class="['pi', icon, 'text-xl', alert && value > 0 ? 'text-red-400' : 'text-slate-300']" />
      </div>
    </div>`
}
</script>
