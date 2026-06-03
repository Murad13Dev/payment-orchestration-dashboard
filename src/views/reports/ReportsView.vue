<template>
  <div>
    <h1 class="text-2xl font-bold text-slate-800 mb-6">Reports</h1>

    <TabView v-model:activeIndex="activeTab">

      <!-- Payments -->
      <TabPanel header="Payments">
        <ReportFilters v-model:from="from" v-model:to="to" @fetch="loadPayments"
                       :csv-url="`/admin/reports/payments?from=${from}&to=${to}&format=csv`" />
        <DataTable :value="paymentRows" :loading="loadingPayments" size="small" data-key="paymentId">
          <Column field="merchantOrderId" header="Order ID" />
          <Column field="shopName" header="Shop" />
          <Column header="Amount">
            <template #body="{ data }">{{ (data.amount/100).toFixed(2) }} {{ data.currency }}</template>
          </Column>
          <Column header="Status">
            <template #body="{ data }"><Tag :value="data.status" :severity="pSeverity(data.status)" /></template>
          </Column>
          <Column field="type" header="Type" />
          <Column header="Created">
            <template #body="{ data }">{{ fmtDate(data.createdAt) }}</template>
          </Column>
          <template #empty><div class="py-6 text-center text-slate-400 text-sm">No data. Select date range and click Fetch.</div></template>
        </DataTable>
      </TabPanel>

      <!-- Provider Success Rate -->
      <TabPanel header="Provider Success Rate">
        <ReportFilters v-model:from="from" v-model:to="to" @fetch="loadProviderRate"
                       :csv-url="`/admin/reports/provider-success-rate?from=${from}&to=${to}&format=csv`" />
        <DataTable :value="providerRows" :loading="loadingProvider" size="small">
          <Column field="providerCode" header="Provider" />
          <Column field="totalAttempts" header="Total" />
          <Column field="succeeded" header="Succeeded" />
          <Column field="failed" header="Failed" />
          <Column field="declined" header="Declined" />
          <Column header="Success Rate">
            <template #body="{ data }">
              <span :class="data.successRatePct >= 90 ? 'text-green-600 font-semibold' : data.successRatePct >= 70 ? 'text-yellow-600' : 'text-red-600'">
                {{ data.successRatePct.toFixed(1) }}%
              </span>
            </template>
          </Column>
          <template #empty><div class="py-6 text-center text-slate-400 text-sm">No data.</div></template>
        </DataTable>
      </TabPanel>

      <!-- Merchant Volume -->
      <TabPanel header="Merchant Volume">
        <ReportFilters v-model:from="from" v-model:to="to" @fetch="loadMerchantVolume"
                       :csv-url="`/admin/reports/merchant-volume?from=${from}&to=${to}&format=csv`" />
        <DataTable :value="merchantRows" :loading="loadingMerchant" size="small">
          <Column field="shopName" header="Shop" />
          <Column field="currency" header="Currency" />
          <Column field="paymentCount" header="Payments" />
          <Column field="succeededCount" header="Succeeded" />
          <Column header="Volume">
            <template #body="{ data }">{{ (data.totalSucceededAmount/100).toFixed(2) }}</template>
          </Column>
          <Column header="Rate">
            <template #body="{ data }">
              <span :class="data.successRatePct >= 90 ? 'text-green-600' : 'text-yellow-600'">
                {{ data.successRatePct.toFixed(1) }}%
              </span>
            </template>
          </Column>
          <template #empty><div class="py-6 text-center text-slate-400 text-sm">No data.</div></template>
        </DataTable>
      </TabPanel>

      <!-- Refunds -->
      <TabPanel header="Refunds">
        <ReportFilters v-model:from="from" v-model:to="to" @fetch="loadRefunds"
                       :csv-url="`/admin/reports/refunds?from=${from}&to=${to}&format=csv`" />
        <DataTable :value="refundRows" :loading="loadingRefunds" size="small" data-key="refundId">
          <Column field="merchantOrderId" header="Order ID" />
          <Column header="Amount">
            <template #body="{ data }">{{ (data.amount/100).toFixed(2) }} {{ data.currency }}</template>
          </Column>
          <Column header="Status">
            <template #body="{ data }">
              <Tag :value="data.status" :severity="data.status === 'SUCCEEDED' ? 'success' : 'warn'" />
            </template>
          </Column>
          <Column field="reason" header="Reason" />
          <Column header="Date">
            <template #body="{ data }">{{ fmtDate(data.createdAt) }}</template>
          </Column>
          <template #empty><div class="py-6 text-center text-slate-400 text-sm">No data.</div></template>
        </DataTable>
      </TabPanel>

    </TabView>
  </div>
</template>

<script setup lang="ts">
import { ref, defineComponent, h, onMounted } from 'vue'
import api from '@/api/axios'
import type { ApiResponse, PageResponse } from '@/types'
import TabView from 'primevue/tabview'
import TabPanel from 'primevue/tabpanel'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import Tag from 'primevue/tag'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'

const activeTab = ref(0)

// Shared filters — default to last 30 days so seeded data is visible
const today  = new Date().toISOString().slice(0,10)
const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0,10)
const from = ref(thirtyDaysAgo)
const to   = ref(today)

// Row states
const paymentRows    = ref<any[]>([]); const loadingPayments = ref(false)
const providerRows   = ref<any[]>([]); const loadingProvider = ref(false)
const merchantRows   = ref<any[]>([]); const loadingMerchant = ref(false)
const refundRows     = ref<any[]>([]); const loadingRefunds  = ref(false)

async function loadPayments() {
  loadingPayments.value = true
  try {
    const res = await api.get<ApiResponse<PageResponse<any>>>('/reports/payments', { params: { from: from.value, to: to.value, size: 100 } })
    paymentRows.value = res.data.data.content
  } finally { loadingPayments.value = false }
}

async function loadProviderRate() {
  loadingProvider.value = true
  try {
    const res = await api.get<ApiResponse<any[]>>('/reports/provider-success-rate', { params: { from: from.value, to: to.value } })
    providerRows.value = res.data.data
  } finally { loadingProvider.value = false }
}

async function loadMerchantVolume() {
  loadingMerchant.value = true
  try {
    const res = await api.get<ApiResponse<any[]>>('/reports/merchant-volume', { params: { from: from.value, to: to.value } })
    merchantRows.value = res.data.data
  } finally { loadingMerchant.value = false }
}

async function loadRefunds() {
  loadingRefunds.value = true
  try {
    const res = await api.get<ApiResponse<any[]>>('/reports/refunds', { params: { from: from.value, to: to.value } })
    refundRows.value = res.data.data
  } finally { loadingRefunds.value = false }
}

function pSeverity(s: string) {
  return { SUCCEEDED: 'success', FAILED: 'danger', DECLINED: 'danger', PENDING: 'warn' }[s] ?? 'info'
}
function fmtDate(d: string) { return new Date(d).toLocaleDateString() }

// Auto-load the active tab on mount
onMounted(() => {
  loadPayments()
  loadProviderRate()
  loadMerchantVolume()
  loadRefunds()
})

// Inline ReportFilters component
const ReportFilters = defineComponent({
  props: { from: String, to: String, csvUrl: String },
  emits: ['update:from', 'update:to', 'fetch'],
  setup(props, { emit }) {
    return () => h('div', { class: 'flex gap-3 mb-4 items-end' }, [
      h('div', [
        h('label', { class: 'block text-xs text-slate-500 mb-1' }, 'From'),
        h(InputText, { modelValue: props.from, 'onUpdate:modelValue': (v: string) => emit('update:from', v), type: 'date', class: 'w-36' })
      ]),
      h('div', [
        h('label', { class: 'block text-xs text-slate-500 mb-1' }, 'To'),
        h(InputText, { modelValue: props.to, 'onUpdate:modelValue': (v: string) => emit('update:to', v), type: 'date', class: 'w-36' })
      ]),
      h(Button, { label: 'Fetch', icon: 'pi pi-search', onClick: () => emit('fetch') }),
      h(Button, { label: 'CSV', icon: 'pi pi-download', text: true, onClick: () => { window.open('/api' + props.csvUrl, '_blank') } })
    ])
  }
})
</script>
