<template>
  <div>
    <!-- ── Header ────────────────────────────────────────────────────────── -->
    <div class="flex items-center justify-between mb-5">
      <div>
        <h1 class="text-2xl font-bold text-slate-800">Payments</h1>
        <p class="text-slate-500 text-sm mt-0.5">
          {{ total.toLocaleString() }} transaction{{ total !== 1 ? 's' : '' }} found
        </p>
      </div>
    </div>

    <!-- ── Status tabs ───────────────────────────────────────────────────── -->
    <div class="flex items-center gap-1 mb-4 overflow-x-auto pb-1">
      <button
        v-for="tab in statusTabs"
        :key="tab.value ?? 'all'"
        :class="[
          'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all',
          statusFilter === tab.value
            ? 'bg-slate-800 text-white shadow-sm'
            : 'text-slate-500 hover:bg-slate-100 hover:text-slate-700'
        ]"
        @click="statusFilter = tab.value; load(0)"
      >
        <span v-if="tab.dot" :class="['w-1.5 h-1.5 rounded-full', tab.dot]" />
        {{ tab.label }}
      </button>
    </div>

    <!-- ── Filters bar ───────────────────────────────────────────────────── -->
    <div class="bg-white border border-slate-200 rounded-xl px-4 py-3 mb-4 flex flex-wrap items-center gap-3">
      <!-- Search -->
      <div class="relative flex-1 min-w-[180px] max-w-xs">
        <i class="pi pi-search absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs" />
        <input
          v-model="search"
          type="text"
          placeholder="Search by Order ID or Merchant…"
          class="w-full pl-8 pr-3 py-2 text-sm border border-slate-200 rounded-lg outline-none focus:border-blue-400 transition-colors"
          @keyup.enter="load(0)"
        />
      </div>

      <!-- Currency -->
      <select
        v-model="currencyFilter"
        class="px-3 py-2 text-sm border border-slate-200 rounded-lg outline-none focus:border-blue-400 bg-white text-slate-700 transition-colors"
        @change="load(0)"
      >
        <option value="">All currencies</option>
        <option v-for="c in currencies" :key="c" :value="c">{{ c }}</option>
      </select>

      <!-- Date range -->
      <div class="flex items-center gap-2">
        <div class="relative">
          <i class="pi pi-calendar absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs pointer-events-none" />
          <input
            v-model="dateFrom"
            type="date"
            class="pl-8 pr-3 py-2 text-sm border border-slate-200 rounded-lg outline-none focus:border-blue-400 bg-white text-slate-700 transition-colors"
            @change="load(0)"
          />
        </div>
        <span class="text-slate-300 text-sm">→</span>
        <input
          v-model="dateTo"
          type="date"
          class="px-3 py-2 text-sm border border-slate-200 rounded-lg outline-none focus:border-blue-400 bg-white text-slate-700 transition-colors"
          @change="load(0)"
        />
      </div>

      <!-- Search button -->
      <button
        class="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
        @click="load(0)"
      >
        <i class="pi pi-search text-xs" />
        Search
      </button>

      <!-- Clear -->
      <button
        v-if="hasFilters"
        class="flex items-center gap-1.5 px-3 py-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 text-sm rounded-lg transition-colors"
        @click="clearFilters"
      >
        <i class="pi pi-times text-xs" />
        Clear
      </button>
    </div>

    <!-- ── Table ─────────────────────────────────────────────────────────── -->
    <div class="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <DataTable
        :value="items"
        :loading="loading"
        :rows="pageSize"
        :total-records="total"
        lazy paginator
        data-key="id"
        row-hover
        class="cursor-pointer text-sm"
        @page="onPage"
        @row-click="e => router.push(`/payments/${e.data.id}`)"
      >
        <template #loading>
          <div class="flex items-center justify-center py-16 gap-3">
            <div class="w-5 h-5 border-2 border-blue-500/20 border-t-blue-500 rounded-full animate-spin" />
            <span class="text-slate-400 text-sm">Loading…</span>
          </div>
        </template>

        <!-- Payment ID -->
        <Column header="Payment ID" style="width:150px">
          <template #body="{ data }">
            <code class="text-xs text-blue-600 font-mono hover:text-blue-800 transition-colors">
              {{ data.id.slice(0, 8) }}…
            </code>
          </template>
        </Column>

        <!-- Merchant (shopName as proxy) -->
        <Column header="Merchant" style="min-width:130px">
          <template #body="{ data }">
            <span class="text-sm font-medium text-slate-700 truncate block max-w-[130px]">
              {{ data.shopName || '—' }}
            </span>
          </template>
        </Column>

        <!-- Order ID -->
        <Column header="Order ID" style="min-width:130px">
          <template #body="{ data }">
            <code class="text-xs text-slate-500 font-mono">{{ data.merchantOrderId }}</code>
          </template>
        </Column>

        <!-- Amount -->
        <Column header="Amount" style="width:130px">
          <template #body="{ data }">
            <div>
              <span class="font-bold text-slate-800 tabular-nums">
                {{ (data.amount / 100).toLocaleString('en-US', { minimumFractionDigits: 2 }) }}
              </span>
              <span class="text-slate-400 text-xs ml-1">{{ data.currency }}</span>
            </div>
          </template>
        </Column>

        <!-- Status -->
        <Column header="Status" style="width:155px">
          <template #body="{ data }">
            <span :class="['inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold', chip(data.status).cls]">
              <span :class="['w-1.5 h-1.5 rounded-full', chip(data.status).dot]" />
              {{ data.status.replace(/_/g, ' ') }}
            </span>
          </template>
        </Column>

        <!-- Method -->
        <Column header="Method" style="width:110px">
          <template #body="{ data }">
            <span class="text-xs text-slate-500">{{ data.paymentMethod || data.type || '—' }}</span>
          </template>
        </Column>

        <!-- Country -->
        <Column header="Country" style="width:80px">
          <template #body="{ data }">
            <span class="text-xs text-slate-500">{{ data.customerCountry || '—' }}</span>
          </template>
        </Column>

        <!-- Date -->
        <Column header="Date" style="width:140px">
          <template #body="{ data }">
            <div>
              <span class="text-xs text-slate-700 font-medium">{{ fmtDate(data.createdAt) }}</span>
              <span class="block text-[10px] text-slate-400">{{ fmtTime(data.createdAt) }}</span>
            </div>
          </template>
        </Column>

        <!-- Chevron -->
        <Column header="" style="width:40px">
          <template #body>
            <i class="pi pi-angle-right text-slate-300" @click.stop />
          </template>
        </Column>

        <template #empty>
          <div class="flex flex-col items-center py-16 text-slate-400">
            <i class="pi pi-credit-card text-4xl text-slate-200 mb-3" />
            <p class="font-medium text-slate-500">No payments found</p>
            <p class="text-sm mt-1">Try adjusting your filters</p>
          </div>
        </template>
      </DataTable>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { paymentApi } from '@/api/payments'
import type { PaymentResponse, PaymentStatus } from '@/types'
import DataTable from 'primevue/datatable'
import Column    from 'primevue/column'

const router = useRouter()
const route  = useRoute()

const items    = ref<PaymentResponse[]>([])
const total    = ref(0)
const loading  = ref(false)
const page     = ref(0)
const pageSize = 20

// ── Filters ───────────────────────────────────────────────────────────────────

const statusFilter   = ref<PaymentStatus | null>((route.query.status as PaymentStatus) || null)
const search         = ref((route.query.search as string) || '')
const currencyFilter = ref('')
const dateFrom       = ref('')
const dateTo         = ref('')

const currencies = ['USD', 'EUR', 'GBP', 'AZN', 'TRY', 'UAH']

const hasFilters = computed(() =>
  !!statusFilter.value || !!search.value || !!currencyFilter.value || !!dateFrom.value || !!dateTo.value)

// ── Status tabs ───────────────────────────────────────────────────────────────

const statusTabs = [
  { label: 'All',                value: null,                  dot: null              },
  { label: 'Succeeded',          value: 'SUCCEEDED' as PaymentStatus,   dot: 'bg-emerald-500'  },
  { label: 'Declined',           value: 'DECLINED' as PaymentStatus,    dot: 'bg-red-400'      },
  { label: 'Failed',             value: 'FAILED' as PaymentStatus,      dot: 'bg-red-600'      },
  { label: 'Pending',            value: 'PENDING' as PaymentStatus,     dot: 'bg-amber-500'    },
  { label: 'In Progress',        value: 'IN_PROGRESS' as PaymentStatus, dot: 'bg-blue-500'     },
  { label: 'Refunded',           value: 'REFUNDED' as PaymentStatus,    dot: 'bg-violet-500'   },
  { label: 'Cancelled',          value: 'CANCELLED' as PaymentStatus,   dot: 'bg-slate-400'    },
]

// ── Load ──────────────────────────────────────────────────────────────────────

async function load(p = page.value) {
  loading.value = true; page.value = p
  try {
    const params: Record<string, unknown> = { page: p, size: pageSize }
    if (statusFilter.value)   params.status   = statusFilter.value
    if (currencyFilter.value) params.currency = currencyFilter.value
    if (dateFrom.value)       params.dateFrom = dateFrom.value + 'T00:00:00'
    if (dateTo.value)         params.dateTo   = dateTo.value   + 'T23:59:59'
    const res = await paymentApi.list(params)
    items.value = res.data.data.content
    total.value = res.data.data.totalElements
  } finally { loading.value = false }
}

function clearFilters() {
  statusFilter.value = null; search.value = ''; currencyFilter.value = ''
  dateFrom.value = ''; dateTo.value = ''
  load(0)
}

function onPage(e: any) { load(e.page) }

watch(() => route.query, (q) => {
  statusFilter.value = (q.status as PaymentStatus) || null
  search.value       = (q.search as string) || ''
  load(0)
})

onMounted(() => load(0))

// ── Chip helpers ──────────────────────────────────────────────────────────────

function chip(s: string) {
  const m: Record<string, { cls: string; dot: string }> = {
    SUCCEEDED:          { cls: 'bg-emerald-100 text-emerald-700', dot: 'bg-emerald-500' },
    FAILED:             { cls: 'bg-red-100 text-red-600',         dot: 'bg-red-500'     },
    DECLINED:           { cls: 'bg-red-50 text-red-500',          dot: 'bg-red-400'     },
    IN_PROGRESS:        { cls: 'bg-blue-100 text-blue-700',       dot: 'bg-blue-500'    },
    PENDING:            { cls: 'bg-amber-100 text-amber-700',     dot: 'bg-amber-500'   },
    CREATED:            { cls: 'bg-slate-100 text-slate-500',     dot: 'bg-slate-400'   },
    CANCELLED:          { cls: 'bg-slate-100 text-slate-400',     dot: 'bg-slate-300'   },
    EXPIRED:            { cls: 'bg-slate-100 text-slate-400',     dot: 'bg-slate-300'   },
    REFUNDED:           { cls: 'bg-violet-100 text-violet-700',   dot: 'bg-violet-500'  },
    PARTIALLY_REFUNDED: { cls: 'bg-violet-50 text-violet-600',    dot: 'bg-violet-400'  }
  }
  return m[s] ?? { cls: 'bg-slate-100 text-slate-500', dot: 'bg-slate-400' }
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}
function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
}
</script>
