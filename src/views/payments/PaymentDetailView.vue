<template>
  <div v-if="loading" class="flex justify-center py-16"><ProgressSpinner /></div>

  <div v-else-if="payment">
    <!-- Header -->
    <div class="flex items-center gap-4 mb-6">
      <Button icon="pi pi-arrow-left" text @click="router.back()" />
      <div>
        <h1 class="text-xl font-bold text-slate-800 font-mono">{{ payment.id }}</h1>
        <p class="text-slate-500 text-sm">Order: {{ payment.merchantOrderId }}</p>
      </div>
      <Tag :value="payment.status" :severity="statusSeverity(payment.status)" class="ml-auto text-sm" />
    </div>

    <!-- Info + tabs -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6 mb-6">
      <!-- Payment info -->
      <div class="lg:col-span-1 bg-white rounded-xl border border-slate-200 p-5 space-y-3 text-sm">
        <InfoRow label="Amount" :value="`${(payment.amount / 100).toFixed(2)} ${payment.currency}`" mono />
        <InfoRow label="Type" :value="payment.type" />
        <InfoRow label="Method" :value="payment.paymentMethod || '—'" />
        <InfoRow label="Risk" :value="payment.riskDecision || 'ALLOW'" />
        <InfoRow label="Country" :value="payment.customerCountry || '—'" />
        <InfoRow label="IP" :value="payment.customerIp || '—'" />
        <InfoRow label="Created" :value="formatDate(payment.createdAt)" />
        <InfoRow label="Updated" :value="formatDate(payment.updatedAt)" />
      </div>

      <!-- Right: tabs -->
      <div class="lg:col-span-2">
        <TabView>
          <!-- Attempts -->
          <TabPanel header="Attempts">
            <DataTable :value="attempts" size="small" data-key="id">
              <Column field="attemptNumber" header="#" style="width:40px" />
              <Column field="providerCode"  header="Provider" />
              <Column header="Status" style="width:120px">
                <template #body="{ data }">
                  <Tag :value="data.status" :severity="attemptSeverity(data.status)" />
                </template>
              </Column>
              <Column field="providerPaymentRef" header="Provider Ref" style="width:180px">
                <template #body="{ data }">
                  <code class="text-xs">{{ data.providerPaymentRef || '—' }}</code>
                </template>
              </Column>
              <Column header="Error">
                <template #body="{ data }">
                  <span class="text-xs text-red-500">{{ data.errorCode ? `${data.errorCode}: ${data.errorMessage}` : '' }}</span>
                </template>
              </Column>
              <Column header="Started" style="width:140px">
                <template #body="{ data }">{{ data.startedAt ? formatDate(data.startedAt) : '—' }}</template>
              </Column>
              <template #empty><div class="py-6 text-center text-slate-400 text-sm">No attempts</div></template>
            </DataTable>
          </TabPanel>

          <!-- Events -->
          <TabPanel header="History">
            <div class="space-y-2 max-h-64 overflow-y-auto">
              <div v-for="e in events" :key="e.id"
                   class="flex items-center gap-3 text-sm border-b border-slate-100 pb-2">
                <span class="text-slate-400 text-xs w-32 flex-shrink-0">{{ formatDate(e.createdAt) }}</span>
                <div class="flex items-center gap-2">
                  <Tag v-if="e.oldStatus" :value="e.oldStatus" :severity="statusSeverity(e.oldStatus)" class="text-xs" />
                  <i v-if="e.newStatus" class="pi pi-arrow-right text-slate-300 text-xs" />
                  <Tag v-if="e.newStatus" :value="e.newStatus" :severity="statusSeverity(e.newStatus)" class="text-xs" />
                </div>
                <span class="text-slate-500 text-xs ml-auto">{{ e.actor }}</span>
              </div>
              <div v-if="!events.length" class="py-6 text-center text-slate-400 text-sm">No events</div>
            </div>
          </TabPanel>

          <!-- Fees -->
          <TabPanel header="Fees">
            <DataTable :value="fees" size="small" data-key="id">
              <Column field="feeType" header="Type" style="width:60px" />
              <Column header="Gross">
                <template #body="{ data }">{{ (data.grossAmount / 100).toFixed(2) }} {{ data.currency }}</template>
              </Column>
              <Column header="Fee">
                <template #body="{ data }">{{ (data.feeAmount / 100).toFixed(2) }}</template>
              </Column>
              <Column header="Net">
                <template #body="{ data }">
                  <span class="font-semibold">{{ (data.netAmount / 100).toFixed(2) }}</span>
                </template>
              </Column>
              <template #empty><div class="py-4 text-center text-slate-400 text-sm">No fees</div></template>
            </DataTable>
          </TabPanel>

          <!-- Refunds -->
          <TabPanel header="Refunds">
            <DataTable :value="refunds" size="small" data-key="refundId">
              <Column header="Amount">
                <template #body="{ data }">{{ (data.amount / 100).toFixed(2) }} {{ data.currency }}</template>
              </Column>
              <Column header="Status">
                <template #body="{ data }">
                  <Tag :value="data.status" :severity="data.status === 'SUCCEEDED' ? 'success' : 'warn'" />
                </template>
              </Column>
              <Column field="reason" header="Reason" />
              <Column header="Date">
                <template #body="{ data }">{{ formatDate(data.createdAt) }}</template>
              </Column>
              <template #empty><div class="py-4 text-center text-slate-400 text-sm">No refunds</div></template>
            </DataTable>
          </TabPanel>
        </TabView>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { paymentApi } from '@/api/payments'
import type { PaymentResponse, PaymentAttemptResponse, PaymentEventResponse, PaymentFeeResponse, RefundResponse } from '@/types'
import ProgressSpinner from 'primevue/progressspinner'
import Button from 'primevue/button'
import Tag from 'primevue/tag'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import TabView from 'primevue/tabview'
import TabPanel from 'primevue/tabpanel'

const route   = useRoute()
const router  = useRouter()
const id      = route.params.id as string

const loading  = ref(true)
const payment  = ref<PaymentResponse | null>(null)
const attempts = ref<PaymentAttemptResponse[]>([])
const events   = ref<PaymentEventResponse[]>([])
const fees     = ref<PaymentFeeResponse[]>([])
const refunds  = ref<RefundResponse[]>([])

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
  } finally { loading.value = false }
})

function statusSeverity(s: string) {
  const m: Record<string, string> = {
    SUCCEEDED: 'success', FAILED: 'danger', DECLINED: 'danger',
    PENDING: 'warn', IN_PROGRESS: 'warn', CREATED: 'info',
    CANCELLED: 'secondary', EXPIRED: 'secondary',
    REFUNDED: 'success', PARTIALLY_REFUNDED: 'warn'
  }
  return m[s] ?? 'info'
}

function attemptSeverity(s: string) {
  return { SUCCEEDED: 'success', FAILED: 'danger', DECLINED: 'danger', ERROR: 'danger', TIMEOUT: 'warn', PROCESSING: 'warn' }[s] ?? 'info'
}

function formatDate(d: string) {
  return new Date(d).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' })
}

const InfoRow = {
  props: ['label', 'value', 'mono'],
  template: `<div class="flex justify-between"><span class="text-slate-400">{{ label }}</span>
    <span :class="mono ? 'font-mono' : ''" class="text-slate-700 font-medium">{{ value }}</span></div>`
}
</script>
