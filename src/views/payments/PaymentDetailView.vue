<template>
  <div v-if="loading" class="flex justify-center py-16"><ProgressSpinner /></div>

  <div v-else-if="!payment" class="card p-12 text-center text-slate-400">
    <i class="pi pi-exclamation-circle text-4xl mb-3 block text-slate-300" />
    <p class="font-medium">Payment not found</p>
  </div>

  <div v-else>
    <!-- Header -->
    <div class="flex items-center gap-4 mb-6">
      <button @click="router.back()"
              class="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 transition-colors">
        <i class="pi pi-arrow-left text-sm" />
      </button>
      <div class="flex-1 min-w-0">
        <div class="flex items-center gap-2 flex-wrap">
          <code class="text-sm font-mono text-slate-600 bg-slate-100 px-2 py-0.5 rounded">{{ payment.id }}</code>
          <span :class="['inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold',
                         statusChip(payment.status).cls]">
            <span :class="['w-1.5 h-1.5 rounded-full', statusChip(payment.status).dot]" />
            {{ payment.status.replace(/_/g,' ') }}
          </span>
        </div>
        <p class="text-slate-500 text-sm mt-0.5">Order: <span class="font-mono">{{ payment.merchantOrderId }}</span></p>
      </div>
      <!-- Investigation button — support & operations view -->
      <Button
        label="Investigate"
        icon="pi pi-search"
        severity="secondary"
        size="small"
        @click="router.push({ name: 'payment-investigation', params: { id: payment.id } })"
      />
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6">

      <!-- Left: Payment info card -->
      <div class="card p-5 space-y-3 text-sm">
        <h3 class="font-semibold text-slate-700 text-sm mb-4 flex items-center gap-2">
          <i class="pi pi-info-circle text-slate-400" />
          Payment Info
        </h3>
        <div v-for="row in infoRows" :key="row.label" class="flex justify-between items-center py-1 border-b border-slate-50 last:border-0">
          <span class="text-slate-400 text-xs">{{ row.label }}</span>
          <span :class="['font-medium text-xs', row.mono ? 'font-mono' : '']">{{ row.value }}</span>
        </div>
      </div>

      <!-- Right: Tabs -->
      <div class="lg:col-span-2">
        <Tabs v-model:value="activeTab">
          <TabList>
            <Tab value="attempts">
              <span class="flex items-center gap-1.5">
                <i class="pi pi-bolt text-xs" />
                Attempts
                <span v-if="attempts.length" class="bg-blue-100 text-blue-700 text-xs rounded px-1.5">{{ attempts.length }}</span>
              </span>
            </Tab>
            <Tab value="history">
              <span class="flex items-center gap-1.5">
                <i class="pi pi-history text-xs" />
                History
                <span v-if="events.length" class="bg-slate-100 text-slate-600 text-xs rounded px-1.5">{{ events.length }}</span>
              </span>
            </Tab>
            <Tab value="fees">
              <span class="flex items-center gap-1.5">
                <i class="pi pi-percentage text-xs" />
                Fees
                <span v-if="fees.length" class="bg-green-100 text-green-700 text-xs rounded px-1.5">{{ fees.length }}</span>
              </span>
            </Tab>
            <Tab value="refunds">
              <span class="flex items-center gap-1.5">
                <i class="pi pi-replay text-xs" />
                Refunds
                <span v-if="refunds.length" class="bg-violet-100 text-violet-700 text-xs rounded px-1.5">{{ refunds.length }}</span>
              </span>
            </Tab>
          </TabList>

          <TabPanels>
            <!-- Attempts -->
            <TabPanel value="attempts">
              <DataTable :value="attempts" size="small" data-key="id" class="text-xs">
                <Column header="#" style="width:40px">
                  <template #body="{ data }">
                    <span class="font-mono font-bold text-slate-500">{{ data.attemptNumber }}</span>
                  </template>
                </Column>
                <Column header="Provider" field="providerCode" />
                <Column header="Status" style="width:130px">
                  <template #body="{ data }">
                    <span :class="['inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold',
                                   attemptChip(data.status).cls]">
                      <span :class="['w-1.5 h-1.5 rounded-full', attemptChip(data.status).dot]" />
                      {{ data.status }}
                    </span>
                  </template>
                </Column>
                <Column header="Provider Ref" style="width:180px">
                  <template #body="{ data }">
                    <code class="text-xs text-slate-500">{{ data.providerPaymentRef || '—' }}</code>
                  </template>
                </Column>
                <Column header="Error">
                  <template #body="{ data }">
                    <span v-if="data.errorCode" class="text-red-500 text-xs">{{ data.errorCode }}: {{ data.errorMessage }}</span>
                  </template>
                </Column>
                <Column header="Started" style="width:130px">
                  <template #body="{ data }">{{ data.startedAt ? fmtTime(data.startedAt) : '—' }}</template>
                </Column>
                <template #empty>
                  <EmptyState icon="pi-bolt" text="No attempts recorded" />
                </template>
              </DataTable>
            </TabPanel>

            <!-- History -->
            <TabPanel value="history">
              <div class="space-y-2 py-1">
                <div v-for="e in events" :key="e.id"
                     class="flex items-center gap-3 text-xs p-3 rounded-lg bg-slate-50">
                  <span class="text-slate-400 w-28 flex-shrink-0">{{ fmtTime(e.createdAt) }}</span>
                  <div class="flex items-center gap-2 flex-1">
                    <span v-if="e.oldStatus" :class="['px-2 py-0.5 rounded-full font-semibold', statusChip(e.oldStatus).cls]">
                      {{ e.oldStatus }}
                    </span>
                    <i v-if="e.oldStatus && e.newStatus" class="pi pi-arrow-right text-slate-300 text-xs" />
                    <span v-if="e.newStatus" :class="['px-2 py-0.5 rounded-full font-semibold', statusChip(e.newStatus).cls]">
                      {{ e.newStatus }}
                    </span>
                    <span v-if="!e.oldStatus && !e.newStatus" class="text-slate-600 font-medium">{{ e.eventType }}</span>
                  </div>
                  <span class="text-slate-400 text-xs flex-shrink-0">{{ e.actor }}</span>
                </div>
                <div v-if="!events.length" class="py-8 text-center text-slate-400">
                  <i class="pi pi-history text-3xl text-slate-200 block mb-2" />No history
                </div>
              </div>
            </TabPanel>

            <!-- Fees -->
            <TabPanel value="fees">
              <div v-if="payment.status !== 'SUCCEEDED' && payment.status !== 'PARTIALLY_REFUNDED' && payment.status !== 'REFUNDED' && !fees.length"
                   class="py-10 text-center">
                <div class="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-3">
                  <i class="pi pi-percentage text-2xl text-slate-300" />
                </div>
                <p class="text-slate-500 font-medium text-sm">No fees</p>
                <p class="text-slate-400 text-xs mt-1">Fees are only applied to succeeded payments</p>
              </div>
              <DataTable v-else :value="fees" size="small" data-key="id" class="text-xs">
                <Column field="feeType" header="Type" style="width:60px">
                  <template #body="{ data }">
                    <span class="px-2 py-0.5 rounded bg-blue-100 text-blue-700 text-xs font-semibold">{{ data.feeType }}</span>
                  </template>
                </Column>
                <Column header="Gross Amount">
                  <template #body="{ data }">
                    <span class="font-mono tabular-nums">{{ fmt(data.grossAmount, data.currency) }}</span>
                  </template>
                </Column>
                <Column header="Fee">
                  <template #body="{ data }">
                    <span class="font-mono text-red-600 tabular-nums">−{{ fmt(data.feeAmount, data.currency) }}</span>
                  </template>
                </Column>
                <Column header="Net Amount">
                  <template #body="{ data }">
                    <span class="font-mono font-semibold text-emerald-700 tabular-nums">{{ fmt(data.netAmount, data.currency) }}</span>
                  </template>
                </Column>
                <Column header="Rate">
                  <template #body="{ data }">{{ data.feePercent }}%</template>
                </Column>
                <template #empty><EmptyState icon="pi-percentage" text="No fees for this payment" /></template>
              </DataTable>
            </TabPanel>

            <!-- Refunds -->
            <TabPanel value="refunds">
              <DataTable :value="refunds" size="small" data-key="refundId" class="text-xs">
                <Column header="Amount">
                  <template #body="{ data }">
                    <span class="font-mono font-semibold tabular-nums">{{ fmt(data.amount, data.currency) }}</span>
                  </template>
                </Column>
                <Column header="Status" style="width:130px">
                  <template #body="{ data }">
                    <span :class="['px-2 py-0.5 rounded-full text-xs font-semibold',
                                   data.status === 'SUCCEEDED' ? 'bg-emerald-100 text-emerald-700' :
                                   data.status === 'FAILED'    ? 'bg-red-100 text-red-700' :
                                                                 'bg-amber-100 text-amber-700']">
                      {{ data.status }}
                    </span>
                  </template>
                </Column>
                <Column field="reason" header="Reason" />
                <Column header="Date" style="width:130px">
                  <template #body="{ data }">{{ fmtTime(data.createdAt) }}</template>
                </Column>
                <template #empty>
                  <div class="py-10 text-center">
                    <div class="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-3">
                      <i class="pi pi-replay text-2xl text-slate-300" />
                    </div>
                    <p class="text-slate-500 font-medium text-sm">No refunds</p>
                    <p class="text-slate-400 text-xs mt-1">No refunds have been issued for this payment</p>
                  </div>
                </template>
              </DataTable>
            </TabPanel>
          </TabPanels>
        </Tabs>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, defineComponent, h } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { paymentApi } from '@/api/payments'
import type { PaymentResponse, PaymentAttemptResponse, PaymentEventResponse, PaymentFeeResponse, RefundResponse } from '@/types'
import ProgressSpinner from 'primevue/progressspinner'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import Button from 'primevue/button'
import Tabs from 'primevue/tabs'
import TabList from 'primevue/tablist'
import Tab from 'primevue/tab'
import TabPanels from 'primevue/tabpanels'
import TabPanel from 'primevue/tabpanel'

const route   = useRoute()
const router  = useRouter()
const id      = route.params.id as string

const loading  = ref(true)
const activeTab = ref('attempts')
const payment  = ref<PaymentResponse | null>(null)
const attempts = ref<any[]>([])
const events   = ref<any[]>([])
const fees     = ref<any[]>([])
const refunds  = ref<RefundResponse[]>([])

const infoRows = computed(() => {
  if (!payment.value) return []
  const p = payment.value
  return [
    { label: 'Amount',      value: fmt(p.amount, p.currency),   mono: true },
    { label: 'Currency',    value: p.currency,                   mono: true },
    { label: 'Type',        value: p.type || '—',                mono: false },
    { label: 'Method',      value: p.paymentMethod || '—',       mono: false },
    { label: 'Risk',        value: p.riskDecision || 'ALLOW',    mono: false },
    { label: 'Country',     value: p.customerCountry || '—',     mono: false },
    { label: 'IP',          value: p.customerIp || '—',          mono: true  },
    { label: 'Created',     value: fmtTime(p.createdAt),         mono: false },
    { label: 'Updated',     value: fmtTime(p.updatedAt),         mono: false },
  ]
})

onMounted(async () => {
  try {
    const results = await Promise.allSettled([
      paymentApi.getById(id),
      paymentApi.getAttempts(id),
      paymentApi.getEvents(id),
      paymentApi.getFees(id),
      paymentApi.getRefunds(id)
    ])

    if (results[0].status === 'fulfilled') payment.value  = results[0].value.data.data
    if (results[1].status === 'fulfilled') attempts.value = results[1].value.data.data ?? []
    if (results[2].status === 'fulfilled') events.value   = results[2].value.data.data ?? []
    if (results[3].status === 'fulfilled') {
      const fd = results[3].value.data.data
      fees.value = Array.isArray(fd) ? fd : (fd as any)?.content ?? []
    }
    if (results[4].status === 'fulfilled') refunds.value  = results[4].value.data.data ?? []

  } catch (e) {
    console.error('Payment detail load error:', e)
  } finally {
    loading.value = false
  }
})

// ── Formatters ────────────────────────────────────────────────────────────

function fmt(amount: number, currency = 'USD') {
  return (amount / 100).toLocaleString('en-US', { minimumFractionDigits: 2 }) + ' ' + currency
}

function fmtTime(d: string) {
  return new Date(d).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' })
}

function statusChip(s: string) {
  const m: Record<string, { cls: string; dot: string }> = {
    SUCCEEDED:          { cls: 'bg-emerald-100 text-emerald-700', dot: 'bg-emerald-500' },
    FAILED:             { cls: 'bg-red-100 text-red-700',         dot: 'bg-red-500'     },
    DECLINED:           { cls: 'bg-red-100 text-red-600',         dot: 'bg-red-400'     },
    IN_PROGRESS:        { cls: 'bg-blue-100 text-blue-700',       dot: 'bg-blue-500'    },
    PENDING:            { cls: 'bg-amber-100 text-amber-700',     dot: 'bg-amber-500'   },
    CREATED:            { cls: 'bg-slate-100 text-slate-600',     dot: 'bg-slate-400'   },
    CANCELLED:          { cls: 'bg-slate-100 text-slate-500',     dot: 'bg-slate-300'   },
    EXPIRED:            { cls: 'bg-slate-100 text-slate-500',     dot: 'bg-slate-300'   },
    REFUNDED:           { cls: 'bg-violet-100 text-violet-700',   dot: 'bg-violet-500'  },
    PARTIALLY_REFUNDED: { cls: 'bg-violet-100 text-violet-600',   dot: 'bg-violet-400'  },
    AUTHORIZED:         { cls: 'bg-indigo-100 text-indigo-700',   dot: 'bg-indigo-500'  },
  }
  return m[s] ?? { cls: 'bg-slate-100 text-slate-600', dot: 'bg-slate-400' }
}

function attemptChip(s: string) {
  return {
    SUCCEEDED:  { cls: 'bg-emerald-100 text-emerald-700', dot: 'bg-emerald-500' },
    FAILED:     { cls: 'bg-red-100 text-red-700',         dot: 'bg-red-500'     },
    DECLINED:   { cls: 'bg-red-100 text-red-600',         dot: 'bg-red-400'     },
    PROCESSING: { cls: 'bg-blue-100 text-blue-700',       dot: 'bg-blue-500'    },
    ERROR:      { cls: 'bg-orange-100 text-orange-700',   dot: 'bg-orange-500'  },
    TIMEOUT:    { cls: 'bg-amber-100 text-amber-700',     dot: 'bg-amber-500'   },
    PENDING:    { cls: 'bg-slate-100 text-slate-600',     dot: 'bg-slate-400'   },
  }[s] ?? { cls: 'bg-slate-100 text-slate-600', dot: 'bg-slate-400' }
}

// Inline EmptyState
const EmptyState = defineComponent({
  props: ['icon', 'text'],
  template: `<div class="flex flex-col items-center py-10 text-slate-400">
    <div class="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center mb-3">
      <i :class="['pi', icon, 'text-xl text-slate-300']" />
    </div>
    <p class="text-sm text-slate-500">{{ text }}</p>
  </div>`
})
</script>
