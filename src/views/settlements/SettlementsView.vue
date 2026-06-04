<template>
  <div class="flex flex-col h-full">

    <!-- ── Header ─────────────────────────────────────────────────────────── -->
    <div class="flex items-center justify-between mb-4">
      <div>
        <h1 class="text-2xl font-bold text-slate-800">Settlements</h1>
        <p class="text-slate-400 text-sm mt-0.5">Track and manage merchant settlement payouts by payment providers</p>
      </div>
      <Button label="+ New Settlement" icon="pi pi-plus" size="small" @click="showGenerate=true" />
    </div>

    <!-- ── Stats row ──────────────────────────────────────────────────────── -->
    <div class="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-4">
      <!-- Total Paid -->
      <div class="bg-white rounded-2xl border border-slate-200 p-4">
        <p class="text-xs text-slate-400 font-medium mb-1">Total Settled</p>
        <p class="text-xl font-black text-slate-800 leading-tight">
          ${{ (statTotalPaid/100).toLocaleString('en-US',{minimumFractionDigits:2}) }}
        </p>
        <p class="text-xs text-slate-400 mt-1">{{ statPaidCount }} paid settlements</p>
      </div>
      <!-- Pending -->
      <div class="bg-white rounded-2xl border border-slate-200 p-4">
        <p class="text-xs text-slate-400 font-medium mb-1">This Pay</p>
        <p class="text-xl font-black text-emerald-600 leading-tight">
          ${{ (statPending/100).toLocaleString('en-US',{minimumFractionDigits:2}) }}
        </p>
        <p class="text-xs text-slate-400 mt-1">{{ statPendingCount }} awaiting</p>
      </div>
      <!-- Staff Review (CONFIRMED) -->
      <div class="bg-white rounded-2xl border border-slate-200 p-4">
        <p class="text-xs text-slate-400 font-medium mb-1">Staff Review</p>
        <p class="text-xl font-black text-blue-600 leading-tight">{{ statConfirmed }}</p>
        <p class="text-xs text-slate-400 mt-1">Confirmed settlements</p>
      </div>
      <!-- Total count -->
      <div class="bg-white rounded-2xl border border-slate-200 p-4">
        <p class="text-xs text-slate-400 font-medium mb-1">Total</p>
        <p class="text-xl font-black text-slate-800 leading-tight">{{ total }}</p>
        <p class="text-xs text-slate-400 mt-1">All settlements</p>
      </div>
    </div>

    <!-- ── Filters ────────────────────────────────────────────────────────── -->
    <div class="flex gap-2 mb-4 flex-wrap items-center">
      <!-- Status tabs -->
      <div class="flex bg-slate-100 rounded-xl p-1 gap-0.5">
        <button v-for="tab in statusTabs" :key="tab.value ?? 'all'"
                :class="['px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap',
                  statusFilter === tab.value
                    ? 'bg-white shadow-sm text-slate-800'
                    : 'text-slate-500 hover:text-slate-700']"
                @click="statusFilter=tab.value; load(0)">
          {{ tab.label }}
        </button>
      </div>

      <!-- Date range -->
      <DatePicker v-model="dateRange" selection-mode="range" show-icon
                  icon="pi pi-calendar" placeholder="Date range"
                  date-format="M d, yy" class="w-56 ml-auto" :show-button-bar="true"
                  @update:model-value="onDateRange" />

      <Button v-if="statusFilter || dateFrom" icon="pi pi-times" severity="secondary" text
              @click="clearFilters" />

      <!-- Export -->
      <Button icon="pi pi-download" label="Export" severity="secondary" outlined size="small" />
    </div>

    <!-- ── Split panel ────────────────────────────────────────────────────── -->
    <div class="flex gap-4 flex-1 min-h-0">

      <!-- Left: table -->
      <div :class="['transition-all duration-300 overflow-auto', selected ? 'w-[58%]' : 'w-full']">
        <div class="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <DataTable :value="items" :loading="loading" :rows="pageSize" :total-records="total"
                     lazy paginator row-hover class="cursor-pointer" data-key="id"
                     :row-class="r => r.id === selected?.id ? '!bg-blue-50' : ''"
                     @page="e => load(e.page)" @row-click="e => selectRow(e.data)">

            <!-- Settlement ID -->
            <Column header="Settlement ID" style="width:160px">
              <template #body="{ data }">
                <code class="text-xs font-mono font-semibold text-blue-600">
                  SET-{{ new Date(data.createdAt).getFullYear() }}-{{ data.id.replace(/-/g,'').substring(0,6).toUpperCase() }}
                </code>
              </template>
            </Column>

            <!-- Created -->
            <Column header="Created" style="width:110px">
              <template #body="{ data }">
                <span class="text-xs text-slate-500">{{ fmtDate(data.createdAt) }}</span>
              </template>
            </Column>

            <!-- Provider (placeholder — backend fix needed) -->
            <Column header="Provider" style="width:120px">
              <template #body>
                <div class="flex items-center gap-2">
                  <div class="w-7 h-7 rounded-lg bg-gradient-to-br from-slate-700 to-slate-900 flex items-center justify-center flex-shrink-0">
                    <i class="pi pi-server text-white" style="font-size:10px"/>
                  </div>
                  <span class="text-xs text-slate-500 font-medium">Provider</span>
                </div>
              </template>
            </Column>

            <!-- Merchant (placeholder — backend fix needed) -->
            <Column header="Merchant" style="min-width:120px">
              <template #body="{ data }">
                <span class="text-xs text-slate-600 font-medium">—</span>
              </template>
            </Column>

            <!-- Shop -->
            <Column header="Shop" style="min-width:110px">
              <template #body="{ data }">
                <span class="text-xs text-slate-500">{{ data.shopId ? 'shp_'+data.shopId.substring(0,6) : '—' }}</span>
              </template>
            </Column>

            <!-- Period -->
            <Column header="Period" style="width:170px">
              <template #body="{ data }">
                <span class="text-xs text-slate-500 font-mono">
                  {{ fmtShort(data.periodFrom) }} – {{ fmtShort(data.periodTo) }}
                </span>
              </template>
            </Column>

            <!-- Status -->
            <Column header="Status" style="width:120px">
              <template #body="{ data }">
                <Tag :value="data.status" :severity="statusSev(data.status)" />
              </template>
            </Column>

            <!-- Net Amount -->
            <Column header="Amount" style="width:130px">
              <template #body="{ data }">
                <div class="flex items-center gap-1">
                  <span class="font-bold text-emerald-700 font-mono text-sm">
                    {{ fmtMoney(data.netAmount) }}
                  </span>
                  <FlagImg :code="CURRENCY_FLAGS[data.currency]" size="sm" class="opacity-80" />
                  <span class="text-xs text-slate-400">{{ data.currency }}</span>
                </div>
              </template>
            </Column>

            <!-- Actions -->
            <Column header="" style="width:110px">
              <template #body="{ data }">
                <div class="flex items-center gap-1" @click.stop>
                  <Button v-if="data.status==='DRAFT'" icon="pi pi-check" size="small" text rounded
                          v-tooltip="'Confirm'" severity="success" @click="doAction(data.id,'confirm')" />
                  <Button v-if="data.status==='CONFIRMED'" icon="pi pi-money-bill" size="small" text rounded
                          v-tooltip="'Mark Paid'" severity="success" @click="doAction(data.id,'mark-paid')" />
                  <Button v-if="['DRAFT','CONFIRMED'].includes(data.status)" icon="pi pi-times" size="small"
                          text rounded severity="danger" @click="doAction(data.id,'cancel')" />
                  <Button icon="pi pi-download" size="small" text rounded @click="exportCsv(data.id)" />
                  <i class="pi pi-angle-right text-slate-300"/>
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
                  <code class="text-xs font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                    SET-{{ new Date(selected.createdAt).getFullYear() }}-{{ selected.id.replace(/-/g,'').substring(0,6).toUpperCase() }}
                  </code>
                  <Tag :value="selected.status" :severity="statusSev(selected.status)" />
                </div>
                <p class="text-xs text-slate-400 mt-1">
                  {{ fmtShort(selected.periodFrom) }} – {{ fmtShort(selected.periodTo) }}
                </p>
              </div>
              <Button icon="pi pi-times" text rounded size="small" @click="selected=null" />
            </div>

            <div class="p-4 space-y-4">

              <!-- Settlement Breakdown -->
              <div>
                <p class="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Settlement Breakdown</p>
                <div class="space-y-0 bg-slate-50 rounded-xl px-4 py-2">
                  <FinRow label="Gross Amount"  :value="fmtMoney(selected.totalGrossAmount)" :currency="selected.currency" />
                  <FinRow label="Total Fees"    :value="'−'+fmtMoney(selected.totalFees)"    red />
                  <FinRow label="Total Refunds" :value="'−'+fmtMoney(selected.totalRefunds)" red />
                  <div class="border-t border-slate-200 my-1"/>
                  <FinRow label="Net Settlement Amount"
                          :value="fmtMoney(selected.netAmount)"
                          :currency="selected.currency" bold />
                </div>
              </div>

              <!-- Metrics -->
              <div class="grid grid-cols-2 gap-3">
                <div class="bg-slate-50 rounded-xl p-3">
                  <p class="text-xs text-slate-400">Payments</p>
                  <p class="text-xl font-bold text-slate-800">{{ selected.paymentCount }}</p>
                </div>
                <div class="bg-slate-50 rounded-xl p-3">
                  <p class="text-xs text-slate-400">Currency</p>
                  <p class="text-xl font-bold font-mono text-slate-800">{{ selected.currency }}</p>
                </div>
              </div>

              <!-- Timeline -->
              <div class="space-y-0 bg-slate-50/50 rounded-xl px-3 py-1">
                <TRow label="Created"   :value="fmtDate(selected.createdAt)" />
                <TRow v-if="selected.confirmedAt" label="Confirmed" :value="fmtDate(selected.confirmedAt)" />
                <TRow v-if="selected.paidAt"      label="Paid"      :value="fmtDate(selected.paidAt)" />
              </div>

              <!-- Actions -->
              <div class="space-y-2">
                <Button v-if="selected.status==='DRAFT'"
                        label="Confirm Settlement" icon="pi pi-check" severity="success"
                        class="w-full" @click="doAction(selected.id,'confirm')" />
                <Button v-if="selected.status==='CONFIRMED'"
                        label="Mark as Paid" icon="pi pi-money-bill" severity="success"
                        class="w-full" @click="doAction(selected.id,'mark-paid')" />
                <Button v-if="['DRAFT','CONFIRMED'].includes(selected.status)"
                        label="Cancel" icon="pi pi-times" severity="danger" outlined
                        class="w-full" @click="doAction(selected.id,'cancel')" />
                <Button label="Export CSV" icon="pi pi-download" severity="secondary" outlined
                        class="w-full" @click="exportCsv(selected.id)" />
              </div>
            </div>
          </div>
        </div>
      </Transition>
    </div>

    <!-- Generate Dialog -->
    <Dialog v-model:visible="showGenerate" header="New Settlement" :modal="true" :style="{width:'480px'}">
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
          <div/>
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
          <Button label="Cancel" text @click="showGenerate=false" />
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
import FlagImg from '@/components/FlagImg.vue'

const CURRENCY_FLAGS: Record<string,string> = {
  USD:'us', EUR:'eu', GBP:'gb', AZN:'az', TRY:'tr',
  RUB:'ru', UAH:'ua', JPY:'jp', CNY:'cn', CAD:'ca',
  AUD:'au', CHF:'ch', SGD:'sg', AED:'ae', BRL:'br', INR:'in'
}
import DataTable  from 'primevue/datatable'
import Column     from 'primevue/column'
import Button     from 'primevue/button'
import Tag        from 'primevue/tag'
import Dialog     from 'primevue/dialog'
import InputText  from 'primevue/inputtext'
import Select     from 'primevue/select'
import DatePicker from 'primevue/datepicker'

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
const form = ref({ shopId:'', currency:'USD', periodFrom:null as Date|null, periodTo:null as Date|null })

const statusTabs = [
  { label:'All',       value:null         },
  { label:'Draft',     value:'DRAFT'      },
  { label:'Confirmed', value:'CONFIRMED'  },
  { label:'Paid',      value:'PAID'       },
  { label:'Cancelled', value:'CANCELLED'  }
]

// Stats computed from loaded items
const statTotalPaid    = computed(() => items.value.filter(s=>s.status==='PAID').reduce((a,b)=>a+b.netAmount,0))
const statPaidCount    = computed(() => items.value.filter(s=>s.status==='PAID').length)
const statPending      = computed(() => items.value.filter(s=>['DRAFT','CONFIRMED'].includes(s.status)).reduce((a,b)=>a+b.netAmount,0))
const statPendingCount = computed(() => items.value.filter(s=>['DRAFT','CONFIRMED'].includes(s.status)).length)
const statConfirmed    = computed(() => items.value.filter(s=>s.status==='CONFIRMED').length)

function onDateRange(val:Date[]|null) {
  if (val?.[0]) dateFrom.value=val[0].toISOString().slice(0,10); else dateFrom.value=''
  if (val?.[1]) { dateTo.value=val[1].toISOString().slice(0,10); load(0) } else dateTo.value=''
}
function clearFilters() { statusFilter.value=null; dateRange.value=null; dateFrom.value=''; dateTo.value=''; load(0) }

async function load(p=page.value) {
  page.value=p; loading.value=true
  try {
    const params:any={page:p,size:pageSize.value}
    if (statusFilter.value) params.status=statusFilter.value
    const {data}=await settlementApi.list(params)
    items.value=data.data.content
    total.value=data.data.totalElements
  } finally { loading.value=false }
}

function selectRow(item:SettlementResponse) {
  selected.value = selected.value?.id===item.id ? null : item
}

async function doAction(id:string, action:string) {
  if (action==='confirm')   await settlementApi.confirm(id)
  if (action==='mark-paid') await settlementApi.markPaid(id)
  if (action==='cancel')    await settlementApi.cancel(id)
  if (selected.value?.id===id) selected.value=null
  load(page.value)
}

async function generate() {
  saving.value=true
  try {
    await settlementApi.generate({
      shopId:form.value.shopId, currency:form.value.currency.toUpperCase(),
      periodFrom:form.value.periodFrom?.toISOString().slice(0,10),
      periodTo:form.value.periodTo?.toISOString().slice(0,10)
    })
    showGenerate.value=false; load(0)
  } finally { saving.value=false }
}

async function exportCsv(id:string) {
  const res=await settlementApi.exportCsv(id)
  const url=URL.createObjectURL(new Blob([res.data]))
  const a=document.createElement('a'); a.href=url; a.download=`settlement-${id}.csv`; a.click()
  URL.revokeObjectURL(url)
}

function fmtMoney(v:number) { return (v/100).toLocaleString('en-US',{minimumFractionDigits:2}) }
function fmtDate(d:string)   { return new Date(d).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}) }
function fmtShort(d:string)  { return new Date(d).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}) }
function statusSev(s:string) { return {DRAFT:'info',CONFIRMED:'warn',PAID:'success',CANCELLED:'secondary'}[s]??'info' }

onMounted(async () => {
  const {data}=await shopApi.list({size:100})
  shops.value=data.data.content
  load(0)
})

const FinRow = defineComponent({
  props:['label','value','currency','red','bold'],
  setup(props){
    return ()=>h('div',{class:'flex items-center justify-between py-2 border-b border-slate-100 last:border-0'},[
      h('span',{class:'text-sm text-slate-500'},props.label),
      h('div',{class:'flex items-center gap-1.5'},[
        h('span',{class:`font-mono ${props.bold?'text-base font-black text-emerald-600':'text-sm font-semibold'} ${props.red?'text-red-500':'text-slate-800'}`},props.value),
        props.currency && h('span',{class:'text-xs text-slate-400'},props.currency)
      ])
    ])
  }
})

const TRow = defineComponent({
  props:['label','value'],
  template:`<div class="flex justify-between items-center py-1.5 border-b border-slate-100 last:border-0 gap-2">
    <span class="text-xs text-slate-400">{{ label }}</span>
    <span class="text-xs font-medium text-slate-700">{{ value }}</span>
  </div>`
})
</script>

<style scoped>
.slide-right-enter-active,.slide-right-leave-active{transition:all .2s ease}
.slide-right-enter-from,.slide-right-leave-to{opacity:0;transform:translateX(20px)}
</style>
