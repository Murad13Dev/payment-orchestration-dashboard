<template>
  <div>
    <div class="flex items-center justify-between mb-6">
      <div>
        <h1 class="text-2xl font-bold text-slate-800">Payments</h1>
        <p class="text-slate-500 text-sm mt-0.5">{{ total.toLocaleString() }} total</p>
      </div>
    </div>

    <!-- Filters -->
    <div class="flex flex-wrap gap-3 mb-4">
      <Select v-model="statusFilter" :options="statusOptions" option-label="label" option-value="value"
              placeholder="All statuses" class="w-48" @change="load(0)" show-clear />
      <InputText v-model="shopIdFilter" placeholder="Shop ID..." class="w-64" @keyup.enter="load(0)" />
      <InputText v-model="currencyFilter" placeholder="Currency (USD)" class="w-28" @keyup.enter="load(0)" />
      <Button icon="pi pi-refresh" text @click="load(0)" />
    </div>

    <div class="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <DataTable :value="items" :loading="loading" :rows="pageSize" :total-records="total"
                 lazy paginator @page="onPage" data-key="id">
        <Column field="id" header="Payment ID" style="width:200px">
          <template #body="{ data }">
            <code class="text-xs text-blue-600 cursor-pointer hover:underline"
                  @click="router.push(`/payments/${data.id}`)">{{ data.id.slice(0,8) }}…</code>
          </template>
        </Column>
        <Column field="merchantOrderId" header="Order ID" />
        <Column header="Amount" style="width:120px">
          <template #body="{ data }">
            <span class="font-mono text-sm">{{ (data.amount / 100).toFixed(2) }} {{ data.currency }}</span>
          </template>
        </Column>
        <Column header="Status" style="width:140px">
          <template #body="{ data }">
            <Tag :value="data.status" :severity="statusSeverity(data.status)" />
          </template>
        </Column>
        <Column field="type" header="Type" style="width:100px" />
        <Column field="riskDecision" header="Risk" style="width:100px">
          <template #body="{ data }">
            <Tag v-if="data.riskDecision && data.riskDecision !== 'ALLOW'"
                 :value="data.riskDecision" severity="warn" class="text-xs" />
          </template>
        </Column>
        <Column header="Created" style="width:160px">
          <template #body="{ data }">{{ formatDate(data.createdAt) }}</template>
        </Column>
        <Column header="" style="width:60px">
          <template #body="{ data }">
            <Button icon="pi pi-eye" text rounded size="small"
                    @click="router.push(`/payments/${data.id}`)" />
          </template>
        </Column>
        <template #empty><div class="text-center py-12 text-slate-400">No payments found</div></template>
      </DataTable>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { paymentApi } from '@/api/payments'
import type { PaymentResponse, PaymentStatus } from '@/types'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import Tag from 'primevue/tag'

const router = useRouter()
const items        = ref<PaymentResponse[]>([])
const loading      = ref(false)
const total        = ref(0)
const page         = ref(0)
const pageSize     = 20
const statusFilter = ref<PaymentStatus | null>(null)
const shopIdFilter = ref('')
const currencyFilter = ref('')

const statusOptions = [
  { label: 'Created',            value: 'CREATED'            },
  { label: 'Pending',            value: 'PENDING'            },
  { label: 'In Progress',        value: 'IN_PROGRESS'        },
  { label: 'Succeeded',          value: 'SUCCEEDED'          },
  { label: 'Failed',             value: 'FAILED'             },
  { label: 'Declined',           value: 'DECLINED'           },
  { label: 'Cancelled',          value: 'CANCELLED'          },
  { label: 'Expired',            value: 'EXPIRED'            },
  { label: 'Refunded',           value: 'REFUNDED'           },
  { label: 'Partially Refunded', value: 'PARTIALLY_REFUNDED' }
]

async function load(p = page.value) {
  loading.value = true
  page.value = p
  try {
    const params: Record<string, unknown> = { page: p, size: pageSize }
    if (statusFilter.value)   params.status   = statusFilter.value
    if (shopIdFilter.value)   params.shopId   = shopIdFilter.value
    if (currencyFilter.value) params.currency = currencyFilter.value.toUpperCase()
    const res = await paymentApi.list(params)
    const pg = res.data.data
    items.value = pg.content
    total.value = pg.totalElements
  } finally { loading.value = false }
}

function onPage(e: { page: number }) { load(e.page) }

function statusSeverity(s: string) {
  const m: Record<string, string> = {
    SUCCEEDED: 'success', FAILED: 'danger', DECLINED: 'danger',
    PENDING: 'warn', IN_PROGRESS: 'warn', CREATED: 'info',
    CANCELLED: 'secondary', EXPIRED: 'secondary',
    REFUNDED: 'success', PARTIALLY_REFUNDED: 'warn'
  }
  return m[s] ?? 'info'
}

function formatDate(d: string) {
  return new Date(d).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' })
}

onMounted(() => load(0))
</script>
