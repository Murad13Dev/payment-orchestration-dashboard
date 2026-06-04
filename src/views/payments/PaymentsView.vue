<template>
  <div>
    <!-- ── Header ────────────────────────────────────────────────────────── -->
    <div class="flex items-center justify-between mb-5">
      <div>
        <h1 class="text-2xl font-bold text-slate-800">Payments</h1>
        <p class="text-slate-400 text-sm mt-0.5">
          {{ total.toLocaleString() }} transaction{{ total !== 1 ? 's' : '' }} found
        </p>
      </div>
    </div>

    <!-- ── Status tabs ───────────────────────────────────────────────────── -->
    <div class="flex items-center gap-1 mb-4 overflow-x-auto pb-1">
      <button v-for="tab in statusTabs" :key="tab.value ?? 'all'"
              :class="['flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all',
                statusFilter === tab.value
                  ? 'bg-slate-800 text-white shadow-sm'
                  : 'text-slate-500 hover:bg-slate-100 hover:text-slate-700']"
              @click="statusFilter = tab.value; load(0)">
        <span v-if="tab.dot" :class="['w-1.5 h-1.5 rounded-full', tab.dot]"/>
        {{ tab.label }}
      </button>
    </div>

    <!-- ── Filter bar ────────────────────────────────────────────────────── -->
    <div class="bg-white border border-slate-200 rounded-xl px-4 py-3 mb-4 flex flex-wrap items-center gap-2">
      <!-- Search -->
      <IconField class="flex-1 min-w-[200px] max-w-sm">
        <InputIcon class="pi pi-search" />
        <InputText v-model="search" placeholder="Search by Merchant or Merchant..."
                   class="w-full" @keyup.enter="load(0)" />
      </IconField>

      <!-- Currencies -->
      <Select v-model="currencyFilter" :options="currencyOptions"
              option-label="label" option-value="value"
              placeholder="All currencies" show-clear class="w-40" @change="load(0)" />

      <!-- Date range -->
      <DatePicker v-model="dateRange" selection-mode="range" show-icon
                  icon="pi pi-calendar" placeholder="Jan 1, 2026 – Jun 6, 2026"
                  date-format="M d, yy" class="w-56" :show-button-bar="true"
                  @update:model-value="onDateRange" />

      <!-- Search -->
      <Button icon="pi pi-search" label="Search" @click="load(0)" />

      <!-- Clear -->
      <Button v-if="hasFilters" icon="pi pi-times" severity="secondary" text @click="clearFilters" />

      <!-- Export (right aligned) -->
      <Button icon="pi pi-download" label="Export" severity="secondary" outlined class="ml-auto" />
    </div>

    <!-- ── Table ──────────────────────────────────────────────────────────── -->
    <div class="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <DataTable :value="items" :loading="loading" :rows="pageSize"
                 :total-records="total" lazy paginator
                 row-hover data-key="id"
                 @page="onPage"
                 @row-click="e => router.push(`/payments/${e.data.id}`)">

        <template #loading>
          <div class="flex justify-center py-10 gap-2 text-slate-400 text-sm">
            <div class="w-4 h-4 border-2 border-blue-200 border-t-blue-500 rounded-full animate-spin"/>
            Loading…
          </div>
        </template>

        <!-- 1. Payment ID -->
        <Column header="Payment ID" style="width:150px">
          <template #body="{ data }">
            <code class="text-xs font-mono font-semibold text-blue-600">
              pay_{{ data.id.replace(/-/g,'').substring(0,8) }}
            </code>
          </template>
        </Column>

        <!-- 2. Shop ID -->
        <Column header="Shop ID" style="width:120px">
          <template #body="{ data }">
            <code class="text-xs font-mono text-slate-400">
              shp_{{ (data.shopId ?? data.id).replace(/-/g,'').substring(0,6) }}
            </code>
          </template>
        </Column>

        <!-- 3. Merchant (shopName as proxy — backend'de düzəldiləcək) -->
        <Column header="Merchant" style="min-width:130px">
          <template #body="{ data }">
            <span class="text-sm font-semibold text-slate-700 truncate block max-w-[130px]">
              {{ data.shopName || '—' }}
            </span>
          </template>
        </Column>

        <!-- 4. Shop (merchantOrderId as proxy — backend'de düzəldiləcək) -->
        <Column header="Shop" style="min-width:120px">
          <template #body="{ data }">
            <span class="text-xs text-slate-500 font-mono truncate block max-w-[120px]">
              {{ data.merchantOrderId }}
            </span>
          </template>
        </Column>

        <!-- 5. Amount -->
        <Column header="Amount" style="width:130px">
          <template #body="{ data }">
            <span class="text-sm font-semibold text-slate-800 font-mono tabular-nums">
              ${{ (data.amount / 100).toLocaleString('en-US', { minimumFractionDigits: 2 }) }}
            </span>
            <span class="inline-flex items-center gap-1 ml-1">
              <FlagImg :code="CURRENCY_FLAGS[data.currency]" size="sm" class="opacity-80" />
              <span class="text-xs text-slate-400">{{ data.currency }}</span>
            </span>
          </template>
        </Column>

        <!-- 6. Status -->
        <Column header="Status" style="width:145px">
          <template #body="{ data }">
            <span :class="['inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold',
                           chip(data.status).cls]">
              <span :class="['w-1.5 h-1.5 rounded-full flex-shrink-0', chip(data.status).dot]"/>
              {{ data.status.replace(/_/g,' ') }}
            </span>
          </template>
        </Column>

        <!-- 7. Method -->
        <Column header="Method" style="width:120px">
          <template #body="{ data }">
            <span class="text-xs text-slate-500 font-medium">
              {{ fmtMethod(data.paymentMethod) || data.type || '—' }}
            </span>
          </template>
        </Column>

        <!-- 8. Risk (riskDecision → Low/Medium/High) -->
        <Column header="Risk" style="width:90px">
          <template #body="{ data }">
            <span v-if="data.riskDecision && data.riskDecision !== 'ALLOW'"
                  :class="['text-xs font-semibold px-2 py-0.5 rounded-full',
                           riskChip(data.riskDecision).cls]">
              {{ riskChip(data.riskDecision).label }}
            </span>
            <span v-else class="text-xs text-slate-400 font-medium">Low</span>
          </template>
        </Column>

        <!-- 9. Created At -->
        <Column header="Created At" style="width:120px">
          <template #body="{ data }">
            <div>
              <p class="text-xs text-slate-600 font-medium">{{ fmtDate(data.createdAt) }}</p>
              <p class="text-[10px] text-slate-400">{{ fmtTime(data.createdAt) }}</p>
            </div>
          </template>
        </Column>

        <!-- 10. Actions -->
        <Column header="" style="width:50px">
          <template #body="{ data }">
            <button @click.stop="router.push(`/payments/${data.id}`)"
                    class="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-blue-600 transition-colors">
              <i class="pi pi-eye text-sm"/>
            </button>
          </template>
        </Column>

        <template #empty>
          <div class="flex flex-col items-center py-16 text-slate-400">
            <i class="pi pi-credit-card text-4xl text-slate-200 mb-3"/>
            <p class="font-medium text-slate-500">No payments found</p>
            <p class="text-sm mt-1">Try adjusting your filters</p>
          </div>
        </template>
      </DataTable>
    </div>

    <!-- Bottom hint -->
    <p class="text-xs text-slate-400 mt-2 text-right">
      Showing {{ items.length }} of {{ total.toLocaleString() }} transactions
    </p>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { paymentApi } from '@/api/payments'
import type { PaymentResponse, PaymentStatus } from '@/types'
import FlagImg from '@/components/FlagImg.vue'
import DataTable  from 'primevue/datatable'
import Column     from 'primevue/column'
import IconField  from 'primevue/iconfield'
import InputIcon  from 'primevue/inputicon'
import InputText  from 'primevue/inputtext'
import Select     from 'primevue/select'
import DatePicker from 'primevue/datepicker'
import Button     from 'primevue/button'

const router = useRouter()
const route  = useRoute()

const CURRENCY_FLAGS: Record<string,string> = {
  USD:'us', EUR:'eu', GBP:'gb', AZN:'az', TRY:'tr',
  RUB:'ru', UAH:'ua', JPY:'jp', CNY:'cn', CAD:'ca',
  AUD:'au', CHF:'ch', SGD:'sg', AED:'ae', BRL:'br', INR:'in'
}

const items    = ref<PaymentResponse[]>([])
const total    = ref(0)
const loading  = ref(false)
const page     = ref(0)
const pageSize = 16

// Filters
const statusFilter   = ref<PaymentStatus | null>((route.query.status as PaymentStatus) || null)
const search         = ref((route.query.search as string) || '')
const currencyFilter = ref<string | null>(null)
const dateRange      = ref<Date[] | null>(null)
const dateFrom       = ref('')
const dateTo         = ref('')

const currencyOptions = ['USD','EUR','GBP','AZN','TRY','UAH','CAD','AUD'].map(c=>({label:c,value:c}))

const hasFilters = computed(() =>
  !!statusFilter.value || !!search.value || !!currencyFilter.value || !!dateFrom.value)

// Status tabs
const statusTabs = [
  { label:'All',        value:null,                            dot:null            },
  { label:'Succeeded',  value:'SUCCEEDED'    as PaymentStatus, dot:'bg-emerald-500'},
  { label:'Declined',   value:'DECLINED'     as PaymentStatus, dot:'bg-orange-400' },
  { label:'Failed',     value:'FAILED'       as PaymentStatus, dot:'bg-red-500'    },
  { label:'Pending',    value:'PENDING'      as PaymentStatus, dot:'bg-amber-400'  },
  { label:'In Progress',value:'IN_PROGRESS'  as PaymentStatus, dot:'bg-blue-500'   },
  { label:'Refunded',   value:'REFUNDED'     as PaymentStatus, dot:'bg-violet-500' },
]

function onDateRange(val: Date[] | null) {
  if (val?.[0]) dateFrom.value = val[0].toISOString().slice(0,10); else dateFrom.value=''
  if (val?.[1]) { dateTo.value = val[1].toISOString().slice(0,10); load(0) } else dateTo.value=''
}

async function load(p = page.value) {
  loading.value = true; page.value = p
  try {
    const params: Record<string,unknown> = { page:p, size:pageSize }
    if (statusFilter.value)   params.status   = statusFilter.value
    if (currencyFilter.value) params.currency = currencyFilter.value
    if (dateFrom.value)       params.dateFrom = dateFrom.value+'T00:00:00'
    if (dateTo.value)         params.dateTo   = dateTo.value  +'T23:59:59'
    const res = await paymentApi.list(params)
    items.value = res.data.data.content
    total.value = res.data.data.totalElements
  } finally { loading.value = false }
}

function clearFilters() {
  statusFilter.value=null; search.value=''; currencyFilter.value=null
  dateRange.value=null; dateFrom.value=''; dateTo.value=''; load(0)
}
function onPage(e:any) { load(e.page) }

// ── Chip helpers ──────────────────────────────────────────────────────────────

function chip(s: string) {
  const m: Record<string,{cls:string;dot:string}> = {
    SUCCEEDED:          {cls:'bg-emerald-100 text-emerald-700', dot:'bg-emerald-500'},
    FAILED:             {cls:'bg-red-100 text-red-600',         dot:'bg-red-500'    },
    DECLINED:           {cls:'bg-orange-100 text-orange-600',   dot:'bg-orange-400' },
    IN_PROGRESS:        {cls:'bg-blue-100 text-blue-700',       dot:'bg-blue-500'   },
    PENDING:            {cls:'bg-amber-100 text-amber-700',     dot:'bg-amber-400'  },
    CREATED:            {cls:'bg-slate-100 text-slate-500',     dot:'bg-slate-400'  },
    CANCELLED:          {cls:'bg-slate-100 text-slate-400',     dot:'bg-slate-300'  },
    EXPIRED:            {cls:'bg-slate-100 text-slate-400',     dot:'bg-slate-300'  },
    REFUNDED:           {cls:'bg-violet-100 text-violet-700',   dot:'bg-violet-500' },
    PARTIALLY_REFUNDED: {cls:'bg-violet-50 text-violet-600',    dot:'bg-violet-400' }
  }
  return m[s] ?? {cls:'bg-slate-100 text-slate-500', dot:'bg-slate-400'}
}

function riskChip(r: string) {
  const m: Record<string,{cls:string;label:string}> = {
    ALLOW:        {cls:'bg-emerald-100 text-emerald-700', label:'Low'    },
    REVIEW:       {cls:'bg-amber-100 text-amber-700',     label:'Medium' },
    REQUIRE_3DS:  {cls:'bg-blue-100 text-blue-700',       label:'3DS'    },
    BLOCK:        {cls:'bg-red-100 text-red-600',         label:'High'   },
  }
  return m[r] ?? {cls:'bg-slate-100 text-slate-500', label:r}
}

function fmtMethod(m?: string) {
  const map: Record<string,string> = {
    CARD:'Card', BANK_TRANSFER:'Bank Transfer', WALLET:'Wallet',
    BNPL:'BNPL', CRYPTO:'Crypto'
  }
  return m ? (map[m] ?? m) : null
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', {month:'short', day:'numeric', year:'numeric'})
}
function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString('en-GB', {hour:'2-digit', minute:'2-digit'})
}

watch(() => route.query, q => {
  statusFilter.value = (q.status as PaymentStatus) || null
  search.value       = (q.search  as string) || ''
  load(0)
})

onMounted(() => load(0))
</script>
