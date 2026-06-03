<template>
  <div>
    <!-- Header -->
    <div class="flex items-center justify-between mb-6">
      <div>
        <h1 class="page-title">Payments</h1>
        <p class="text-slate-500 text-sm mt-0.5">
          <span v-if="total > 0">{{ total.toLocaleString() }} transactions found</span>
          <span v-else>No transactions found</span>
        </p>
      </div>
    </div>

    <!-- Filters -->
    <div class="card mb-4">
      <div class="p-4 flex flex-wrap gap-3">
        <Select
          v-model="statusFilter"
          :options="statusOptions"
          option-label="label"
          option-value="value"
          placeholder="All statuses"
          class="w-44"
          show-clear
          @change="load(0)"
        />
        <InputText
          v-model="shopIdFilter"
          placeholder="Filter by Shop ID…"
          class="w-60"
          @keyup.enter="load(0)"
        />
        <InputText
          v-model="currencyFilter"
          placeholder="Currency (USD)"
          class="w-32"
          @keyup.enter="load(0)"
        />
        <button @click="load(0)"
                class="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white transition-colors"
                style="background: var(--brand-600)">
          <i class="pi pi-search text-xs" />
          Search
        </button>
        <button v-if="statusFilter || shopIdFilter || currencyFilter"
                @click="clearFilters"
                class="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-slate-500 hover:bg-slate-100 transition-colors">
          <i class="pi pi-times text-xs" />
          Clear
        </button>
      </div>
    </div>

    <!-- Table -->
    <div class="card overflow-hidden">
      <DataTable
        :value="items"
        :loading="loading"
        :rows="pageSize"
        :total-records="total"
        lazy
        paginator
        @page="onPage"
        data-key="id"
        class="text-sm"
      >
        <template #loading>
          <div class="flex items-center justify-center py-16 gap-3">
            <div class="w-6 h-6 border-2 border-blue-500/20 border-t-blue-500 rounded-full animate-spin" />
            <span class="text-slate-400">Loading payments…</span>
          </div>
        </template>

        <Column header="Payment ID" style="width: 180px">
          <template #body="{ data }">
            <button @click="router.push(`/payments/${data.id}`)"
                    class="flex items-center gap-2 group">
              <code class="text-xs text-blue-600 group-hover:text-blue-800 font-mono transition-colors">
                {{ data.id.slice(0,8) }}…
              </code>
              <i class="pi pi-arrow-up-right text-xs text-blue-400 opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>
          </template>
        </Column>

        <Column field="merchantOrderId" header="Order ID">
          <template #body="{ data }">
            <span class="font-mono text-xs text-slate-600">{{ data.merchantOrderId }}</span>
          </template>
        </Column>

        <Column header="Amount" style="width: 130px">
          <template #body="{ data }">
            <span class="font-semibold text-slate-800 tabular-nums">
              {{ (data.amount / 100).toLocaleString('en-US', { minimumFractionDigits: 2 }) }}
            </span>
            <span class="text-slate-400 text-xs ml-1">{{ data.currency }}</span>
          </template>
        </Column>

        <Column header="Status" style="width: 150px">
          <template #body="{ data }">
            <span :class="['inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold',
                           statusChip(data.status).cls]">
              <span :class="['w-1.5 h-1.5 rounded-full', statusChip(data.status).dot]" />
              {{ data.status.replace(/_/g, ' ') }}
            </span>
          </template>
        </Column>

        <Column header="Type / Method" style="width: 140px">
          <template #body="{ data }">
            <div>
              <span class="text-xs font-medium text-slate-600">{{ data.type || '—' }}</span>
              <span v-if="data.paymentMethod" class="block text-xs text-slate-400">{{ data.paymentMethod }}</span>
            </div>
          </template>
        </Column>

        <Column header="Risk" style="width: 100px">
          <template #body="{ data }">
            <span v-if="data.riskDecision && data.riskDecision !== 'ALLOW'"
                  :class="['inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold',
                           data.riskDecision === 'BLOCK' ? 'bg-red-100 text-red-700' :
                           data.riskDecision === 'REVIEW' ? 'bg-yellow-100 text-yellow-700' : 'bg-orange-100 text-orange-700']">
              {{ data.riskDecision }}
            </span>
            <span v-else class="text-slate-300 text-xs">—</span>
          </template>
        </Column>

        <Column header="Date" style="width: 150px">
          <template #body="{ data }">
            <div>
              <span class="text-xs text-slate-700">{{ new Date(data.createdAt).toLocaleDateString() }}</span>
              <span class="block text-xs text-slate-400">{{ new Date(data.createdAt).toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' }) }}</span>
            </div>
          </template>
        </Column>

        <Column header="" style="width: 50px">
          <template #body="{ data }">
            <button @click="router.push(`/payments/${data.id}`)"
                    class="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors">
              <i class="pi pi-chevron-right text-xs" />
            </button>
          </template>
        </Column>

        <template #empty>
          <div class="flex flex-col items-center py-16 text-slate-400">
            <div class="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mb-4">
              <i class="pi pi-credit-card text-2xl text-slate-300" />
            </div>
            <p class="font-medium text-slate-500">No payments found</p>
            <p class="text-sm mt-1">Try adjusting your filters</p>
          </div>
        </template>
      </DataTable>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { paymentApi } from '@/api/payments'
import type { PaymentResponse, PaymentStatus } from '@/types'
import { watch } from 'vue'
import { useRoute } from 'vue-router'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'

const router      = useRouter()
const route       = useRoute()
const items        = ref<PaymentResponse[]>([])
const loading      = ref(false)
const total        = ref(0)
const page         = ref(0)
const pageSize     = 20
const statusFilter = ref<PaymentStatus | null>((route.query.status as PaymentStatus) || null)
const shopIdFilter = ref((route.query.shopId as string) || '')
const currencyFilter = ref('')

const statusOptions = [
  { label: 'Created',             value: 'CREATED'            },
  { label: 'Pending',             value: 'PENDING'            },
  { label: 'In Progress',         value: 'IN_PROGRESS'        },
  { label: 'Succeeded',           value: 'SUCCEEDED'          },
  { label: 'Failed',              value: 'FAILED'             },
  { label: 'Declined',            value: 'DECLINED'           },
  { label: 'Cancelled',           value: 'CANCELLED'          },
  { label: 'Expired',             value: 'EXPIRED'            },
  { label: 'Refunded',            value: 'REFUNDED'           },
  { label: 'Partially Refunded',  value: 'PARTIALLY_REFUNDED' }
]

async function load(p = page.value) {
  loading.value = true; page.value = p
  try {
    const params: Record<string, unknown> = { page: p, size: pageSize }
    if (statusFilter.value)   params.status   = statusFilter.value
    if (shopIdFilter.value)   params.shopId   = shopIdFilter.value
    if (currencyFilter.value) params.currency = currencyFilter.value.toUpperCase()
    const res = await paymentApi.list(params)
    items.value = res.data.data.content
    total.value = res.data.data.totalElements
  } finally { loading.value = false }
}

function clearFilters() {
  statusFilter.value = null; shopIdFilter.value = ''; currencyFilter.value = ''
  load(0)
}

function onPage(e: { page: number }) { load(e.page) }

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
    PARTIALLY_REFUNDED: { cls: 'bg-violet-100 text-violet-600',   dot: 'bg-violet-400'  }
  }
  return m[s] ?? { cls: 'bg-slate-100 text-slate-600', dot: 'bg-slate-400' }
}

// Re-apply filters when URL query changes (e.g. navigating from dashboard or notifications)
watch(() => route.query, (q) => {
  statusFilter.value   = (q.status as PaymentStatus) || null
  shopIdFilter.value   = (q.shopId as string) || ''
  load(0)
})

onMounted(() => load(0))
</script>
