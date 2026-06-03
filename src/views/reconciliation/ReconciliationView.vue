<template>
  <div>
    <div class="flex items-center justify-between mb-6">
      <h1 class="text-2xl font-bold text-slate-800">Reconciliation</h1>
      <Button label="Upload File" icon="pi pi-upload" @click="showUpload = true" />
    </div>

    <!-- Imports list -->
    <div class="bg-white rounded-xl border border-slate-200 overflow-hidden mb-6">
      <DataTable :value="imports" :loading="loading" data-key="id">
        <Column field="providerCode" header="Provider" style="width:100px" />
        <Column field="fileName" header="File" />
        <Column header="Status" style="width:120px">
          <template #body="{ data }">
            <Tag :value="data.status" :severity="importSeverity(data.status)" />
          </template>
        </Column>
        <Column header="Results" style="width:220px">
          <template #body="{ data }">
            <div class="flex gap-2 text-xs">
              <span class="text-green-600">✓ {{ data.matchedCount }}</span>
              <span class="text-red-500">⚠ {{ data.mismatchCount }}</span>
              <span class="text-orange-500">↓ {{ data.missingInternalCount }}</span>
              <span class="text-blue-500">↑ {{ data.missingProviderCount }}</span>
            </div>
          </template>
        </Column>
        <Column header="Uploaded" style="width:140px">
          <template #body="{ data }">{{ formatDate(data.createdAt) }}</template>
        </Column>
        <Column header="" style="width:60px">
          <template #body="{ data }">
            <Button icon="pi pi-list" text rounded size="small" @click="viewItems(data.id)" />
          </template>
        </Column>
        <template #empty><div class="text-center py-12 text-slate-400">No reconciliation imports</div></template>
      </DataTable>
    </div>

    <!-- Items panel -->
    <div v-if="selectedImportId" class="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <div class="px-4 py-3 border-b border-slate-100 flex items-center gap-3">
        <h2 class="font-semibold text-slate-700">Items</h2>
        <Select v-model="matchFilter" :options="matchOptions" option-label="label" option-value="value"
                placeholder="All statuses" class="w-44" @change="loadItems(0)" show-clear />
      </div>
      <DataTable :value="reconItems" :loading="itemsLoading" :rows="20" :total-records="itemTotal"
                 lazy paginator @page="e => loadItems(e.page)" data-key="id" size="small">
        <Column field="providerRef" header="Provider Ref" />
        <Column header="Prov. Amount" style="width:110px">
          <template #body="{ data }">{{ data.providerAmount ? fmt(data.providerAmount) : '—' }} {{ data.providerCurrency }}</template>
        </Column>
        <Column header="Int. Amount" style="width:110px">
          <template #body="{ data }">{{ data.internalAmount ? fmt(data.internalAmount) : '—' }}</template>
        </Column>
        <Column header="Match" style="width:160px">
          <template #body="{ data }">
            <Tag :value="data.matchStatus" :severity="matchSeverity(data.matchStatus)" class="text-xs" />
          </template>
        </Column>
        <Column header="Review" style="width:110px">
          <template #body="{ data }">
            <Tag :value="data.reviewStatus" :severity="data.reviewStatus === 'REVIEWED' ? 'success' : 'warn'" class="text-xs" />
          </template>
        </Column>
        <template #empty><div class="text-center py-8 text-slate-400 text-sm">No items</div></template>
      </DataTable>
    </div>

    <!-- Upload Dialog -->
    <Dialog v-model:visible="showUpload" header="Upload Reconciliation File" :modal="true" :style="{ width: '480px' }">
      <div class="space-y-4 pt-2">
        <div><label class="block text-xs text-slate-500 mb-1">Provider Code</label>
          <InputText v-model="uploadForm.providerCode" class="w-full" placeholder="MOCK" /></div>
        <div class="grid grid-cols-2 gap-3">
          <div><label class="block text-xs text-slate-500 mb-1">Period From</label>
            <InputText v-model="uploadForm.periodFrom" class="w-full" placeholder="2026-01-01" /></div>
          <div><label class="block text-xs text-slate-500 mb-1">Period To</label>
            <InputText v-model="uploadForm.periodTo" class="w-full" placeholder="2026-06-30" /></div>
        </div>
        <div><label class="block text-xs text-slate-500 mb-1">CSV File</label>
          <input type="file" accept=".csv" class="text-sm" @change="onFile" /></div>
        <p class="text-xs text-slate-400">CSV format: <code>provider_ref,amount,currency,status</code></p>
        <div class="flex justify-end gap-2">
          <Button label="Cancel" text @click="showUpload = false" />
          <Button label="Upload" :loading="uploading" @click="doUpload" />
        </div>
      </div>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { reconciliationApi } from '@/api/reconciliation'
import type { ReconciliationImportResponse, ReconciliationItemResponse } from '@/types'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import Button from 'primevue/button'
import Tag from 'primevue/tag'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'

const route         = useRoute()
const imports       = ref<ReconciliationImportResponse[]>([])
const loading       = ref(false)
const showUpload    = ref(false)
const uploading     = ref(false)
const uploadForm    = ref({ providerCode: '', periodFrom: '', periodTo: '', file: null as File | null })
const selectedImportId = ref<string | null>((route.query.importId as string) || null)
const reconItems    = ref<ReconciliationItemResponse[]>([])
const itemsLoading  = ref(false)
const itemTotal     = ref(0)
const matchFilter   = ref(null)

const matchOptions = [
  { label: 'Matched',          value: 'MATCHED'          },
  { label: 'Amount Mismatch',  value: 'AMOUNT_MISMATCH'  },
  { label: 'Status Mismatch',  value: 'STATUS_MISMATCH'  },
  { label: 'Missing Internal', value: 'MISSING_INTERNAL' },
  { label: 'Missing Provider', value: 'MISSING_PROVIDER' }
]

async function load() {
  loading.value = true
  try {
    const res = await reconciliationApi.list({ page: 0, size: 50 })
    imports.value = res.data.data.content
  } finally { loading.value = false }
}

async function loadItems(p = 0) {
  if (!selectedImportId.value) return
  itemsLoading.value = true
  try {
    const params: Record<string, unknown> = { page: p, size: 20 }
    if (matchFilter.value) params.matchStatus = matchFilter.value
    const res = await reconciliationApi.listItems(selectedImportId.value, params)
    reconItems.value = res.data.data.content
    itemTotal.value = res.data.data.totalElements
  } finally { itemsLoading.value = false }
}

function viewItems(id: string) { selectedImportId.value = id; loadItems(0) }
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
    showUpload.value = false
    load()
  } finally { uploading.value = false }
}

function importSeverity(s: string) {
  return { UPLOADED: 'info', PROCESSING: 'warn', COMPLETED: 'success', FAILED: 'danger' }[s] ?? 'info'
}
function matchSeverity(s: string) {
  return { MATCHED: 'success', AMOUNT_MISMATCH: 'danger', STATUS_MISMATCH: 'warn', MISSING_INTERNAL: 'danger', MISSING_PROVIDER: 'warn' }[s] ?? 'info'
}
function fmt(v: number) { return (v / 100).toFixed(2) }
function formatDate(d: string) { return new Date(d).toLocaleDateString() }

onMounted(async () => {
  await load()
  // If arrived via notification link, auto-show items for that import
  if (selectedImportId.value) {
    loadItems(0)
  }
})
</script>
