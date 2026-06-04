<template>
  <div class="flex flex-col h-full">

    <!-- ── Header ─────────────────────────────────────────────────────────── -->
    <div class="flex items-center justify-between mb-4">
      <div>
        <h1 class="text-2xl font-bold text-slate-800">Settlements</h1>
        <p class="text-slate-500 text-sm mt-0.5">Track and manage merchant settlement payouts</p>
      </div>
      <Button label="New Settlement" icon="pi pi-plus" size="small" @click="showGenerate = true" />
    </div>

    <!-- ── Stats row ──────────────────────────────────────────────────────── -->
    <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
      <div class="bg-white rounded-xl border border-slate-200 p-4">
        <p class="text-xs text-slate-400 mb-1">Total Settled</p>
        <p class="text-xl font-bold text-slate-800">${{ (stats.totalPaid / 100).toLocaleString('en-US', {minimumFractionDigits:2}) }}</p>
        <p class="text-xs text-slate-400 mt-0.5">{{ stats.paidCount }} settlements paid</p>
      </div>
      <div class="bg-white rounded-xl border border-slate-200 p-4">
        <p class="text-xs text-slate-400 mb-1">Pending</p>
        <p class="text-xl font-bold text-amber-600">${{ (stats.totalPending / 100).toLocaleString('en-US', {minimumFractionDigits:2}) }}</p>
        <p class="text-xs text-slate-400 mt-0.5">{{ stats.pendingCount }} awaiting action</p>
      </div>
      <div class="bg-white rounded-xl border border-slate-200 p-4">
        <p class="text-xs text-slate-400 mb-1">Staff Reviews</p>
        <p class="text-xl font-bold text-blue-600">{{ stats.confirmedCount }}</p>
        <p class="text-xs text-slate-400 mt-0.5">Confirmed settlements</p>
      </div>
      <div class="bg-white rounded-xl border border-slate-200 p-4">
        <p class="text-xs text-slate-400 mb-1">Total</p>
        <p class="text-xl font-bold text-slate-800">{{ total }}</p>
        <p class="text-xs text-slate-400 mt-0.5">All settlements</p>
      </div>
    </div>

    <!-- ── Filters ────────────────────────────────────────────────────────── -->
    <div class="flex gap-2 mb-4 flex-wrap">
      <!-- Status tabs -->
      <div class="flex bg-slate-100 rounded-xl p-1 gap-0.5">
        <button v-for="tab in statusTabs" :key="tab.value ?? 'all'"
                :class="['px-3 py-1.5 rounded-lg text-xs font-semibold transition-all',
                  statusFilter === tab.value
                    ? 'bg-white shadow-sm text-slate-800'
                    : 'text-slate-500 hover:text-slate-700']"
                @click="statusFilter = tab.value; load(0)">
          {{ tab.label }}
        </button>
      </div>

      <DatePicker v-model="dateRange" selection-mode="range" show-icon
                  icon="pi pi-calendar" placeholder="Date range"
                  date-format="d M yy" class="w-52 ml-auto" :show-button-bar="true"
                  @update:model-value="onDateRange" />

      <Button v-if="statusFilter || dateFrom || dateTo" icon="pi pi-times" label="Clear"
              severity="secondary" text @click="clearFilters" />
    </div>

    <!-- ── Split panel ────────────────────────────────────────────────────── -->
    <div class="flex gap-4 flex-1 min-h-0">

      <!-- Left: table -->
      <div :class="['transition-all duration-300 overflow-auto', selected ? 'w-[58%]' : 'w-full']">
        <div class="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <DataTable :value="items" :loading="loading" :rows="pageSize" :total-records="total"
                     lazy paginator row-hover class="cursor-pointer" data-key="id"
                     :row-class="r => r.id === selected?.id ? 'bg-blue-50' : ''"
                     @page="e => load(e.page)" @row-click="e => selectRow(e.data)">

            <!-- Settlement ID -->
            <Column header="Settlement ID" style="width:140px">
              <template #body="{ data }">
                <code class="text-xs text-blue-600 font-mono">{{ data.id.slice(0,10) }}…</code>
              </template>
            </Column>

            <!-- Created -->
            <Column header="Created" style="width:110px">
              <template #body="{ data }">
                <span class="text-xs text-slate-500">{{ fmtDate(data.createdAt) }}</span>
              </template>
            </Column>

            <!-- Period -->
            <Column header="Period">
              <template #body="{ data }">
                <div class="text-xs">
                  <span class="text-slate-600">{{ fmtShort(data.periodFrom) }}</span>
                  <span class="text-slate-300 mx-1">–</span>
                  <span class="text-slate-600">{{ fmtShort(data.periodTo) }}</span>
                </div>
              </template>
            </Column>

            <!-- Status -->
            <Column header="Status" style="width:120px">
              <template #body="{ data }">
                <Tag :value="data.status" :severity="statusSev(data.status)" />
              </template>
            </Column>

            <!-- Net amount -->
            <Column header="Net Amount" style="width:150px">
              <template #body="{ data }">
                <div class="flex items-center gap-1.5">
                  <span class="text-base leading-none">{{ currencyFlag(data.currency) }}</span>
                  <div>
                    <span class="font-bold text-emerald-700 font-mono text-sm">
                      {{ fmtMoney(data.netAmount) }}
                    </span>
                    <span class="text-xs text-slate-400 ml-1">{{ data.currency }}</span>
                  </div>
                </div>
              </template>
            </Column>

            <!-- Payments -->
            <Column header="#Pmts" style="width:70px">
              <template #body="{ data }">
                <span class="text-xs text-slate-500">{{ data.paymentCount }}</span>
              </template>
            </Column>

            <!-- Actions -->
            <Column header="" style="width:100px">
              <template #body="{ data }">
                <div class="flex items-center gap-1" @click.stop>
                  <Button v-if="data.status === 'DRAFT'" icon="pi pi-check" size="small" text rounded
                          v-tooltip="'Confirm'" severity="success" @click="doAction(data.id, 'confirm')" />
                  <Button v-if="data.status === 'CONFIRMED'" icon="pi pi-money-bill" size="small" text rounded
                          v-tooltip="'Mark Paid'" severity="success" @click="doAction(data.id, 'mark-paid')" />
                  <Button v-if="['DRAFT','CONFIRMED'].includes(data.status)" icon="pi pi-times" size="small"
                          text rounded severity="danger" v-tooltip="'Cancel'" @click="doAction(data.id, 'cancel')" />
                  <Button icon="pi pi-download" size="small" text rounded v-tooltip="'Export CSV'"
                          @click="exportCsv(data.id)" />
                  <i class="pi pi-angle-right text-slate-300 ml-0.5" />
                </div>
              </template>
            </Column>

            <template #empty>
              <div class="text-center py-12 text-slate-400">No settlements found</div>
            </template>
          </DataTable>
        </div>
      </div>

      <!-- Right: detail panel -->
      <Transition name="slide-right">
        <div v-if="selected" class="w-[42%] flex-shrink-0 overflow-auto">
          <div class="bg-white rounded-xl border border-slate-200 h-full">

            <!-- Panel header -->
            <div class="flex items-start justify-between p-4 border-b border-slate-100 sticky top-0 bg-white z-10">
              <div>
                <div class="flex items-center gap-2 flex-wrap">
                  <code class="text-xs font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded">{{ selected.id.slice(0,12) }}…</code>
                  <Tag :value="selected.status" :severity="statusSev(selected.status)" />
                </div>
                <p class="text-xs text-slate-400 mt-1">
                  {{ fmtShort(selected.periodFrom) }} – {{ fmtShort(selected.periodTo) }}
                </p>
              </div>
              <Button icon="pi pi-times" text rounded size="small" @click="selected = null" />
            </div>

            <div class="p-4 space-y-4">

              <!-- Financial breakdown -->
              <div>
                <p class="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Settlement Breakdown</p>
                <div class="space-y-0 bg-slate-50 rounded-xl px-4 py-2">
                  <FinRow label="Gross Amount"   :value="fmtMoney(selected.totalGrossAmount)" :currency="selected.currency" />
                  <FinRow label="Total Fees"     :value="'−' + fmtMoney(selected.totalFees)"    color="text-red-500" />
                  <FinRow label="Total Refunds"  :value="'−' + fmtMoney(selected.totalRefunds)" color="text-orange-500" />
                  <div class="flex items-center justify-between py-2.5 border-t border-slate-200 mt-1">
                    <span class="text-sm font-bold text-slate-700">Net Settlement</span>
                    <span class="text-base font-bold text-emerald-600 font-mono">
                      {{ fmtMoney(selected.netAmount) }} {{ selected.currency }}
                    </span>
                  </div>
                </div>
              </div>

              <!-- Metrics -->
              <div class="grid grid-cols-2 gap-3">
                <div class="bg-slate-50 rounded-xl p-3">
                  <p class="text-xs text-slate-400">Payments</p>
                  <p class="text-xl font-bold text-slate-800 mt-0.5">{{ selected.paymentCount }}</p>
                </div>
                <div class="bg-slate-50 rounded-xl p-3">
                  <p class="text-xs text-slate-400">Currency</p>
                  <p class="text-xl font-bold text-slate-800 mt-0.5 font-mono">{{ selected.currency }}</p>
                </div>
              </div>

              <!-- Dates -->
              <div>
                <p class="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Timeline</p>
                <div class="space-y-0 bg-slate-50/50 rounded-xl px-3 py-1">
                  <InfoRow label="Created"    :value="fmtDate(selected.createdAt)" />
                  <InfoRow v-if="selected.confirmedAt" label="Confirmed" :value="fmtDate(selected.confirmedAt)" />
                  <InfoRow v-if="selected.paidAt"      label="Paid"      :value="fmtDate(selected.paidAt)" />
                </div>
              </div>

              <!-- Actions -->
              <div class="space-y-2">
                <p class="text-xs font-bold text-slate-400 uppercase tracking-wider">Actions</p>
                <Button v-if="selected.status === 'DRAFT'"
                        label="Confirm Settlement" icon="pi pi-check" severity="success"
                        class="w-full" @click="doAction(selected.id, 'confirm')" />
                <Button v-if="selected.status === 'CONFIRMED'"
                        label="Mark as Paid" icon="pi pi-money-bill" severity="success"
                        class="w-full" @click="doAction(selected.id, 'mark-paid')" />
                <Button v-if="['DRAFT','CONFIRMED'].includes(selected.status)"
                        label="Cancel" icon="pi pi-times" severity="danger" outlined
                        class="w-full" @click="doAction(selected.id, 'cancel')" />
                <Button label="Export CSV" icon="pi pi-download" severity="secondary" outlined
                        class="w-full" @click="exportCsv(selected.id)" />
              </div>
            </div>
          </div>
        </div>
      </Transition>
    </div>

    <!-- ── Generate Dialog ───────────────────────────────────────────────── -->
    <Dialog v-model:visible="showGenerate" header="Generate Settlement" :modal="true" :style="{ width: '480px' }">
      <form class="space-y-4 pt-2" @submit.prevent="generate">
        <div class="grid grid-cols-2 gap-3">
          <div class="col-span-2">
            <label class="block text-xs text-slate-500 mb-1">Shop</label>
            <Select v-model="form.shopId" :options="shops" option-label="name" option-value="id"
                    placeholder="Select shop" required class="w-full" />
          </div>
          <div>
            <label class="block text-xs text-slate-500 mb-1">Currency</label>
            <InputText v-model="form.currency" class="w-full" maxlength="3" placeholder="USD" required />
          </div>
          <div />
          <div>
            <label class="block text-xs text-slate-500 mb-1">Period From</label>
            <DatePicker v-model="form.periodFrom" class="w-full" date-format="yy-mm-dd" />
          </div>
          <div>
            <label class="block text-xs text-slate-500 mb-1">Period To</label>
            <DatePicker v-model="form.periodTo" class="w-full" date-format="yy-mm-dd" />
          </div>
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <Button label="Cancel" text @click="showGenerate = false" />
          <Button label="Generate" type="submit" :loading="saving" />
        </div>
      </form>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, defineComponent, h } from 'vue'
import { settlementApi } from '@/api/settlements'
import { shopApi }        from '@/api/shops'
import type { SettlementResponse } from '@/types'
import DataTable    from 'primevue/datatable'
import Column       from 'primevue/column'
import Button       from 'primevue/button'
import Tag          from 'primevue/tag'
import Dialog       from 'primevue/dialog'
import InputText    from 'primevue/inputtext'
import IconField    from 'primevue/iconfield'
import InputIcon    from 'primevue/inputicon'
import Select       from 'primevue/select'
import DatePicker   from 'primevue/datepicker'
import { currencyFlag } from '@/composables/useBrand'

const items       = ref<SettlementResponse[]>([])
const total       = ref(0)
const loading     = ref(false)
const saving      = ref(false)
const showGenerate = ref(false)
const selected    = ref<SettlementResponse | null>(null)
const page        = ref(0)
const pageSize    = ref(20)
const shops       = ref<any[]>([])

const statusFilter = ref<string | null>(null)
const dateRange    = ref<Date[] | null>(null)
const dateFrom     = ref('')
const dateTo       = ref('')

function onDateRange(val: Date[] | null) {
  if (val && val[0]) dateFrom.value = val[0].toISOString().slice(0, 10); else dateFrom.value = ''
  if (val && val[1]) { dateTo.value = val[1].toISOString().slice(0, 10); load(0) } else dateTo.value = ''
}

function clearFilters() {
  statusFilter.value = null; dateRange.value = null; dateFrom.value = ''; dateTo.value = ''
  load(0)
}

const statusTabs = [
  { label: 'All',       value: null          },
  { label: 'Draft',     value: 'DRAFT'       },
  { label: 'Confirmed', value: 'CONFIRMED'   },
  { label: 'Paid',      value: 'PAID'        },
  { label: 'Cancelled', value: 'CANCELLED'   }
]

const form = ref({ shopId: '', currency: 'USD', periodFrom: null as Date | null, periodTo: null as Date | null })

// ── Stats ─────────────────────────────────────────────────────────────────────

const stats = computed(() => ({
  totalPaid:      items.value.filter(s => s.status === 'PAID').reduce((a, b) => a + b.netAmount, 0),
  paidCount:      items.value.filter(s => s.status === 'PAID').length,
  totalPending:   items.value.filter(s => ['DRAFT','CONFIRMED'].includes(s.status)).reduce((a, b) => a + b.netAmount, 0),
  pendingCount:   items.value.filter(s => ['DRAFT','CONFIRMED'].includes(s.status)).length,
  confirmedCount: items.value.filter(s => s.status === 'CONFIRMED').length
}))

// ── Load ──────────────────────────────────────────────────────────────────────

async function load(p = page.value) {
  page.value = p; loading.value = true
  try {
    const params: any = { page: p, size: pageSize.value }
    if (statusFilter.value) params.status = statusFilter.value
    const { data } = await settlementApi.list(params)
    items.value = data.data.content
    total.value = data.data.totalElements
  } finally { loading.value = false }
}

function selectRow(item: SettlementResponse) {
  selected.value = selected.value?.id === item.id ? null : item
}

// ── Actions ───────────────────────────────────────────────────────────────────

async function doAction(id: string, action: string) {
  if (action === 'confirm')   await settlementApi.confirm(id)
  if (action === 'mark-paid') await settlementApi.markPaid(id)
  if (action === 'cancel')    await settlementApi.cancel(id)
  if (selected.value?.id === id) selected.value = null
  load(page.value)
}

async function generate() {
  saving.value = true
  try {
    await settlementApi.generate({
      shopId:     form.value.shopId,
      currency:   form.value.currency.toUpperCase(),
      periodFrom: form.value.periodFrom?.toISOString().slice(0, 10),
      periodTo:   form.value.periodTo?.toISOString().slice(0, 10)
    })
    showGenerate.value = false; load(0)
  } finally { saving.value = false }
}

async function exportCsv(id: string) {
  const res = await settlementApi.exportCsv(id)
  const url = URL.createObjectURL(new Blob([res.data]))
  const a = document.createElement('a'); a.href = url; a.download = `settlement-${id}.csv`; a.click()
  URL.revokeObjectURL(url)
}

// ── Formatters ────────────────────────────────────────────────────────────────

function fmtMoney(v: number) { return (v / 100).toLocaleString('en-US', { minimumFractionDigits: 2 }) }
function fmtDate(d: string)   { return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) }
function fmtShort(d: string)  { return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }) }

function statusSev(s: string) {
  return { DRAFT: 'info', CONFIRMED: 'warn', PAID: 'success', CANCELLED: 'secondary' }[s] ?? 'info'
}

onMounted(async () => {
  const { data } = await shopApi.list({ size: 100 })
  shops.value = data.data.content
  load(0)
})

// ── Inline components ─────────────────────────────────────────────────────────

const FinRow = defineComponent({
  props: ['label', 'value', 'currency', 'color'],
  setup(props) {
    return () => h('div', { class: 'flex items-center justify-between py-2 border-b border-slate-100 last:border-0' }, [
      h('span', { class: 'text-sm text-slate-500' }, props.label),
      h('span', { class: `text-sm font-semibold font-mono ${props.color ?? 'text-slate-700'}` },
        props.value + (props.currency ? ' ' + props.currency : ''))
    ])
  }
})

const InfoRow = defineComponent({
  props: ['label', 'value'],
  template: `<div class="flex justify-between items-center py-1.5 border-b border-slate-100 last:border-0 gap-2">
    <span class="text-xs text-slate-400">{{ label }}</span>
    <span class="text-xs font-medium text-slate-700">{{ value }}</span>
  </div>`
})
</script>

<style scoped>
.slide-right-enter-active, .slide-right-leave-active { transition: all 0.2s ease }
.slide-right-enter-from, .slide-right-leave-to { opacity: 0; transform: translateX(20px) }
</style>
