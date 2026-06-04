<template>
  <div class="flex flex-col h-full">

    <!-- ── Header ─────────────────────────────────────────────────────────── -->
    <div class="flex items-center justify-between mb-4">
      <div>
        <h1 class="text-2xl font-bold text-slate-800">Reconciliation</h1>
        <p class="text-slate-500 text-sm mt-0.5">Reconcile provider transactions with internal records</p>
      </div>
      <Button label="Import File" icon="pi pi-upload" size="small" @click="showUpload = true" />
    </div>

    <!-- ── Stats row ──────────────────────────────────────────────────────── -->
    <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
      <StatCard label="Total Imports" :value="imports.length"    icon="pi-file-excel" color="blue"   />
      <StatCard label="Match Rate"    :value="matchRatePct + '%'" icon="pi-check"     color="emerald" />
      <StatCard label="Total Items"   :value="globalStats.total"  icon="pi-list"      color="slate"   />
      <StatCard label="Mismatches"    :value="globalStats.mismatches" icon="pi-exclamation-triangle" color="red" />
    </div>

    <!-- ── Filters ────────────────────────────────────────────────────────── -->
    <div class="flex gap-2 mb-4 flex-wrap">
      <div class="relative flex-1 min-w-[160px] max-w-xs">
        <i class="pi pi-search absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs pointer-events-none" />
        <input v-model="search" type="text" placeholder="Search by provider or file…"
               class="w-full pl-8 pr-3 py-2 text-sm border border-slate-200 rounded-lg outline-none focus:border-blue-400 bg-white"
               @keyup.enter="filterImports" />
      </div>
      <div class="flex items-center gap-2">
        <div class="relative">
          <i class="pi pi-calendar absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs pointer-events-none" />
          <input v-model="dateFrom" type="date"
                 class="pl-8 pr-3 py-2 text-sm border border-slate-200 rounded-lg outline-none focus:border-blue-400 bg-white"
                 @change="filterImports" />
        </div>
        <span class="text-slate-300 text-sm">→</span>
        <input v-model="dateTo" type="date"
               class="px-3 py-2 text-sm border border-slate-200 rounded-lg outline-none focus:border-blue-400 bg-white"
               @change="filterImports" />
      </div>
    </div>

    <!-- ── Main split panel ──────────────────────────────────────────────── -->
    <div class="flex gap-4 flex-1 min-h-0">

      <!-- Left: imports list -->
      <div :class="['flex flex-col gap-4 transition-all duration-300 overflow-auto', selectedImport ? 'w-[55%]' : 'w-full']">

        <!-- Import list -->
        <div class="bg-white rounded-xl border border-slate-200 overflow-hidden flex-1">
          <div class="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <span class="font-semibold text-slate-700 text-sm">Reconciliation Imports</span>
            <span class="text-xs text-slate-400">{{ filteredImports.length }} imports</span>
          </div>

          <div v-if="loading" class="py-12 text-center text-slate-400">
            <div class="w-6 h-6 border-2 border-blue-500/20 border-t-blue-500 rounded-full animate-spin mx-auto mb-2" />
          </div>

          <div v-else-if="!filteredImports.length" class="py-12 text-center text-slate-400 text-sm">
            No imports found
          </div>

          <div v-else class="divide-y divide-slate-100">
            <div
              v-for="imp in filteredImports"
              :key="imp.id"
              :class="['flex items-start gap-4 px-4 py-3.5 cursor-pointer transition-colors hover:bg-slate-50',
                        imp.id === selectedImport?.id ? 'bg-blue-50' : '']"
              @click="selectImport(imp)"
            >
              <!-- Provider icon -->
              <div class="w-9 h-9 rounded-xl bg-gradient-to-br from-slate-700 to-slate-900 flex items-center justify-center flex-shrink-0">
                <i class="pi pi-server text-white text-sm" />
              </div>

              <!-- Info -->
              <div class="flex-1 min-w-0">
                <div class="flex items-center gap-2 flex-wrap mb-1">
                  <span class="font-semibold text-slate-800 text-sm">{{ imp.providerCode }}</span>
                  <Tag :value="imp.status" :severity="importSev(imp.status)" />
                </div>
                <p class="text-xs text-slate-500 truncate">{{ imp.fileName }}</p>
                <p class="text-xs text-slate-400 mt-0.5">
                  {{ imp.periodFrom ? fmtShort(imp.periodFrom) + ' – ' + fmtShort(imp.periodTo!) : '' }}
                  · Uploaded {{ fmtDate(imp.createdAt) }}
                </p>

                <!-- Progress bar (match rate) -->
                <div v-if="imp.totalRecords > 0" class="mt-2">
                  <div class="flex justify-between text-[10px] text-slate-400 mb-1">
                    <span>{{ imp.matchedCount }} matched / {{ imp.totalRecords }} total</span>
                    <span class="font-semibold" :class="matchPct(imp) >= 90 ? 'text-emerald-600' : matchPct(imp) >= 70 ? 'text-amber-600' : 'text-red-500'">
                      {{ matchPct(imp) }}%
                    </span>
                  </div>
                  <div class="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                    <div class="h-full rounded-full transition-all"
                         :class="matchPct(imp) >= 90 ? 'bg-emerald-500' : matchPct(imp) >= 70 ? 'bg-amber-500' : 'bg-red-500'"
                         :style="{ width: matchPct(imp) + '%' }" />
                  </div>
                </div>
              </div>

              <i class="pi pi-angle-right text-slate-300 flex-shrink-0 mt-1" />
            </div>
          </div>
        </div>

        <!-- Mismatch Summary -->
        <div class="bg-white rounded-xl border border-slate-200 p-4 flex-shrink-0">
          <p class="text-sm font-bold text-slate-700 mb-3">
            Mismatch Summary
            <span class="text-xs text-slate-400 font-normal ml-1">(All Imports)</span>
          </p>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <MismatchCard label="Matched"    :value="globalStats.matched"    color="emerald" icon="pi-check-circle" />
            <MismatchCard label="Mismatches" :value="globalStats.mismatches" color="red"     icon="pi-times-circle" />
            <MismatchCard label="Pending"    :value="globalStats.pending"    color="amber"   icon="pi-clock" />
            <MismatchCard label="Missing"    :value="globalStats.missing"    color="slate"   icon="pi-question-circle" />
          </div>
        </div>

      </div>

      <!-- Right: items panel -->
      <Transition name="slide-right">
        <div v-if="selectedImport" class="w-[45%] flex-shrink-0 overflow-auto">
          <div class="bg-white rounded-xl border border-slate-200 h-full flex flex-col">

            <!-- Panel header -->
            <div class="flex items-start justify-between p-4 border-b border-slate-100 sticky top-0 bg-white z-10">
              <div>
                <div class="flex items-center gap-2 flex-wrap">
                  <span class="font-bold text-slate-800">{{ selectedImport.providerCode }}</span>
                  <Tag :value="selectedImport.status" :severity="importSev(selectedImport.status)" />
                </div>
                <p class="text-xs text-slate-500 mt-0.5 truncate max-w-[240px]">{{ selectedImport.fileName }}</p>
              </div>
              <Button icon="pi pi-times" text rounded size="small" @click="selectedImport = null" />
            </div>

            <!-- Summary stats -->
            <div class="grid grid-cols-4 gap-0 border-b border-slate-100">
              <div v-for="s in itemStats" :key="s.label"
                   class="flex flex-col items-center py-3 border-r border-slate-100 last:border-0">
                <span :class="['text-lg font-bold', s.color]">{{ s.value }}</span>
                <span class="text-[10px] text-slate-400 mt-0.5">{{ s.label }}</span>
              </div>
            </div>

            <!-- Filter tabs for items -->
            <div class="flex gap-1 p-3 border-b border-slate-100 overflow-x-auto">
              <button v-for="tab in matchTabs" :key="tab.value ?? 'all'"
                      :class="['px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-all',
                        matchFilter === tab.value ? 'bg-slate-800 text-white' : 'text-slate-500 hover:bg-slate-100']"
                      @click="matchFilter = tab.value; loadItems(0)">
                {{ tab.label }}
              </button>
            </div>

            <!-- Items list -->
            <div class="flex-1 overflow-auto">
              <DataTable :value="reconItems" :loading="itemsLoading" :rows="20" :total-records="itemTotal"
                         lazy paginator @page="e => loadItems(e.page)" data-key="id" size="small">

                <Column field="providerRef" header="Provider Ref" style="min-width:110px">
                  <template #body="{ data }">
                    <code class="text-[10px] font-mono text-slate-500 truncate block max-w-[100px]">
                      {{ data.providerRef || '—' }}
                    </code>
                  </template>
                </Column>

                <Column header="Amounts" style="width:140px">
                  <template #body="{ data }">
                    <div class="text-xs">
                      <span class="text-slate-600">P: {{ data.providerAmount ? fmtMoney(data.providerAmount) : '—' }}</span>
                      <span class="text-slate-400 mx-1">|</span>
                      <span class="text-slate-600">I: {{ data.internalAmount ? fmtMoney(data.internalAmount) : '—' }}</span>
                    </div>
                  </template>
                </Column>

                <Column header="Match" style="width:130px">
                  <template #body="{ data }">
                    <Tag :value="data.matchStatus.replace(/_/g,' ')" :severity="matchSev(data.matchStatus)" class="text-[10px]" />
                  </template>
                </Column>

                <Column header="Review" style="width:90px">
                  <template #body="{ data }">
                    <Tag :value="data.reviewStatus" :severity="data.reviewStatus === 'REVIEWED' ? 'success' : 'warn'" class="text-[10px]" />
                  </template>
                </Column>

                <template #empty>
                  <div class="py-8 text-center text-slate-400 text-sm">No items</div>
                </template>
              </DataTable>
            </div>
          </div>
        </div>
      </Transition>
    </div>

    <!-- ── Upload Dialog ──────────────────────────────────────────────────── -->
    <Dialog v-model:visible="showUpload" header="Import Reconciliation File" :modal="true" :style="{ width: '480px' }">
      <div class="space-y-4 pt-2">
        <div>
          <label class="block text-xs text-slate-500 mb-1">Provider Code *</label>
          <InputText v-model="uploadForm.providerCode" class="w-full" placeholder="MOCK, STRIPE…" />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs text-slate-500 mb-1">Period From</label>
            <InputText v-model="uploadForm.periodFrom" class="w-full" placeholder="2026-01-01" />
          </div>
          <div>
            <label class="block text-xs text-slate-500 mb-1">Period To</label>
            <InputText v-model="uploadForm.periodTo" class="w-full" placeholder="2026-06-30" />
          </div>
        </div>
        <div>
          <label class="block text-xs text-slate-500 mb-1">CSV File *</label>
          <input type="file" accept=".csv"
                 class="block w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                 @change="onFile" />
          <p class="text-xs text-slate-400 mt-1">Format: <code>provider_ref,amount,currency,status</code></p>
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <Button label="Cancel" text @click="showUpload = false" />
          <Button label="Upload & Process" icon="pi pi-upload" :loading="uploading" @click="doUpload" />
        </div>
      </div>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, defineComponent, h } from 'vue'
import { useRoute } from 'vue-router'
import { reconciliationApi } from '@/api/reconciliation'
import type { ReconciliationImportResponse, ReconciliationItemResponse } from '@/types'
import DataTable from 'primevue/datatable'
import Column    from 'primevue/column'
import Button    from 'primevue/button'
import Tag       from 'primevue/tag'
import Dialog    from 'primevue/dialog'
import InputText from 'primevue/inputtext'

const route = useRoute()

const imports        = ref<ReconciliationImportResponse[]>([])
const loading        = ref(false)
const showUpload     = ref(false)
const uploading      = ref(false)
const uploadForm     = ref({ providerCode: '', periodFrom: '', periodTo: '', file: null as File | null })
const selectedImport = ref<ReconciliationImportResponse | null>(null)
const reconItems     = ref<ReconciliationItemResponse[]>([])
const itemsLoading   = ref(false)
const itemTotal      = ref(0)
const matchFilter    = ref<string | null>(null)
const search         = ref('')
const dateFrom       = ref('')
const dateTo         = ref('')

// ── Filters ───────────────────────────────────────────────────────────────────

const filteredImports = computed(() => {
  let res = imports.value
  if (search.value) {
    const q = search.value.toLowerCase()
    res = res.filter(i => i.providerCode.toLowerCase().includes(q) || i.fileName.toLowerCase().includes(q))
  }
  return res
})

function filterImports() { /* reactive via computed */ }

// ── Stats ─────────────────────────────────────────────────────────────────────

const globalStats = computed(() => {
  const all = imports.value
  return {
    total:      all.reduce((a, b) => a + b.totalRecords, 0),
    matched:    all.reduce((a, b) => a + b.matchedCount, 0),
    mismatches: all.reduce((a, b) => a + b.mismatchCount, 0),
    pending:    all.reduce((a, b) => a + (b.totalRecords - b.matchedCount - b.mismatchCount), 0),
    missing:    all.reduce((a, b) => a + b.missingInternalCount + b.missingProviderCount, 0)
  }
})

const matchRatePct = computed(() => {
  const t = globalStats.value.total
  if (!t) return 0
  return Math.round((globalStats.value.matched / t) * 100)
})

const itemStats = computed(() => [
  { label: 'Matched',   value: selectedImport.value?.matchedCount ?? 0,        color: 'text-emerald-600' },
  { label: 'Mismatch',  value: selectedImport.value?.mismatchCount ?? 0,       color: 'text-red-500'     },
  { label: 'Miss Int.', value: selectedImport.value?.missingInternalCount ?? 0, color: 'text-orange-500'  },
  { label: 'Miss Prov.', value: selectedImport.value?.missingProviderCount ?? 0, color: 'text-blue-500'  }
])

// ── Match tabs ────────────────────────────────────────────────────────────────

const matchTabs = [
  { label: 'All',             value: null                },
  { label: 'Matched',         value: 'MATCHED'           },
  { label: 'Amount Mismatch', value: 'AMOUNT_MISMATCH'   },
  { label: 'Missing Internal',value: 'MISSING_INTERNAL'  },
  { label: 'Missing Provider',value: 'MISSING_PROVIDER'  }
]

// ── Load ──────────────────────────────────────────────────────────────────────

async function load() {
  loading.value = true
  try {
    const { data } = await reconciliationApi.list({ page: 0, size: 50 })
    imports.value = data.data.content
  } finally { loading.value = false }
}

async function loadItems(p = 0) {
  if (!selectedImport.value) return
  itemsLoading.value = true
  try {
    const params: any = { page: p, size: 20 }
    if (matchFilter.value) params.matchStatus = matchFilter.value
    const { data } = await reconciliationApi.listItems(selectedImport.value.id, params)
    reconItems.value  = data.data.content
    itemTotal.value   = data.data.totalElements
  } finally { itemsLoading.value = false }
}

function selectImport(imp: ReconciliationImportResponse) {
  if (selectedImport.value?.id === imp.id) { selectedImport.value = null; return }
  selectedImport.value = imp
  matchFilter.value = null
  loadItems(0)
}

// ── Upload ────────────────────────────────────────────────────────────────────

function onFile(e: Event) { uploadForm.value.file = (e.target as HTMLInputElement).files?.[0] ?? null }

async function doUpload() {
  if (!uploadForm.value.file || !uploadForm.value.providerCode) return
  uploading.value = true
  try {
    const fd = new FormData()
    fd.append('file', uploadForm.value.file)
    fd.append('providerCode', uploadForm.value.providerCode)
    if (uploadForm.value.periodFrom) fd.append('periodFrom', uploadForm.value.periodFrom)
    if (uploadForm.value.periodTo)   fd.append('periodTo',   uploadForm.value.periodTo)
    await reconciliationApi.upload(fd)
    showUpload.value = false; load()
  } finally { uploading.value = false }
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function matchPct(imp: ReconciliationImportResponse) {
  if (!imp.totalRecords) return 0
  return Math.round((imp.matchedCount / imp.totalRecords) * 100)
}

function fmtMoney(v: number) { return (v / 100).toFixed(2) }
function fmtDate(d: string)  { return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) }
function fmtShort(d: string) { return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }) }

function importSev(s: string) {
  return { UPLOADED: 'info', PROCESSING: 'warn', COMPLETED: 'success', FAILED: 'danger' }[s] ?? 'info'
}
function matchSev(s: string) {
  return { MATCHED: 'success', AMOUNT_MISMATCH: 'danger', STATUS_MISMATCH: 'warn', MISSING_INTERNAL: 'danger', MISSING_PROVIDER: 'warn' }[s] ?? 'info'
}

onMounted(async () => {
  await load()
  const importId = route.query.importId as string
  if (importId) {
    const imp = imports.value.find(i => i.id === importId)
    if (imp) { selectedImport.value = imp; loadItems(0) }
  }
})

// ── Inline components ─────────────────────────────────────────────────────────

const StatCard = defineComponent({
  props: ['label', 'value', 'icon', 'color'],
  setup(props) {
    const bg: Record<string,string> = { blue: 'bg-blue-100', emerald: 'bg-emerald-100', red: 'bg-red-100', slate: 'bg-slate-100' }
    const ic: Record<string,string> = { blue: 'text-blue-600', emerald: 'text-emerald-600', red: 'text-red-600', slate: 'text-slate-500' }
    return () => h('div', { class: 'bg-white rounded-xl border border-slate-200 px-4 py-3 flex items-center gap-3' }, [
      h('div', { class: `w-9 h-9 rounded-lg ${bg[props.color]} flex items-center justify-center flex-shrink-0` },
        [h('i', { class: `pi ${props.icon} text-sm ${ic[props.color]}` })]),
      h('div', {}, [
        h('p', { class: 'text-xl font-bold text-slate-800 leading-tight' }, props.value),
        h('p', { class: 'text-xs text-slate-400 mt-0.5' }, props.label)
      ])
    ])
  }
})

const MismatchCard = defineComponent({
  props: ['label', 'value', 'color', 'icon'],
  setup(props) {
    const tc: Record<string,string> = { emerald: 'text-emerald-600', red: 'text-red-500', amber: 'text-amber-600', slate: 'text-slate-500' }
    return () => h('div', { class: 'bg-slate-50 rounded-xl p-3 text-center' }, [
      h('i', { class: `pi ${props.icon} text-lg ${tc[props.color]} block mb-1` }),
      h('p', { class: `text-xl font-bold ${tc[props.color]}` }, props.value),
      h('p', { class: 'text-xs text-slate-400 mt-0.5' }, props.label)
    ])
  }
})
</script>

<style scoped>
.slide-right-enter-active, .slide-right-leave-active { transition: all 0.2s ease }
.slide-right-enter-from, .slide-right-leave-to { opacity: 0; transform: translateX(20px) }
</style>
