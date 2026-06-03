<template>
  <div>
    <div class="flex items-center justify-between mb-6">
      <h1 class="text-2xl font-bold text-slate-800">Disputes</h1>
      <Button label="Open Dispute" icon="pi pi-plus" @click="showCreate = true" />
    </div>

    <div class="flex gap-3 mb-4">
      <Select v-model="statusFilter" :options="statusOptions" option-label="label" option-value="value"
              placeholder="All statuses" class="w-48" @change="load(0)" show-clear />
    </div>

    <div class="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <DataTable :value="items" :loading="loading" :rows="20" :total-records="total" lazy paginator @page="onPage" data-key="id">
        <Column field="id" header="ID" style="width:160px">
          <template #body="{ data }"><code class="text-xs text-slate-500">{{ data.id.slice(0,8) }}…</code></template>
        </Column>
        <Column field="providerDisputeRef" header="Provider Ref" />
        <Column header="Amount" style="width:120px">
          <template #body="{ data }">{{ (data.amount/100).toFixed(2) }} {{ data.currency }}</template>
        </Column>
        <Column header="Status" style="width:160px">
          <template #body="{ data }">
            <Tag :value="data.status" :severity="disputeSeverity(data.status)" />
          </template>
        </Column>
        <Column field="reason" header="Reason" />
        <Column header="Due Date" style="width:120px">
          <template #body="{ data }">
            <span :class="isOverdue(data.dueDate) ? 'text-red-600 font-semibold' : ''">
              {{ data.dueDate ? new Date(data.dueDate).toLocaleDateString() : '—' }}
            </span>
          </template>
        </Column>
        <Column header="Actions" style="width:140px">
          <template #body="{ data }">
            <div class="flex gap-1">
              <Button icon="pi pi-eye" text rounded size="small" @click="selectDispute(data)" />
              <Button v-if="!['WON','LOST','CLOSED'].includes(data.status)"
                      icon="pi pi-pencil" text rounded size="small" @click="selectDispute(data, true)" />
            </div>
          </template>
        </Column>
        <template #empty><div class="text-center py-12 text-slate-400">No disputes found</div></template>
      </DataTable>
    </div>

    <!-- Detail / Update Panel -->
    <Dialog v-model:visible="showDetail" :header="`Dispute — ${selected?.id?.slice(0,8)}`"
            :modal="true" :style="{ width: '560px' }">
      <div v-if="selected" class="space-y-4 pt-2">
        <div class="grid grid-cols-2 gap-3 text-sm">
          <div><span class="text-slate-400">Payment ID</span><br/><code class="text-xs">{{ selected.paymentId }}</code></div>
          <div><span class="text-slate-400">Amount</span><br/><span class="font-semibold">{{ (selected.amount/100).toFixed(2) }} {{ selected.currency }}</span></div>
          <div><span class="text-slate-400">Reason</span><br/>{{ selected.reason || '—' }}</div>
          <div><span class="text-slate-400">Provider Ref</span><br/><code class="text-xs">{{ selected.providerDisputeRef || '—' }}</code></div>
        </div>
        <div v-if="editing" class="space-y-3 border-t border-slate-100 pt-4">
          <Select v-model="updateForm.status" :options="statusOptions" option-label="label" option-value="value"
                  class="w-full" placeholder="New status" />
          <Textarea v-model="updateForm.notes" class="w-full" rows="2" placeholder="Notes..." />
          <div class="flex justify-end gap-2">
            <Button label="Cancel" text @click="editing = false" />
            <Button label="Update" @click="doUpdate" />
          </div>
        </div>
      </div>
    </Dialog>

    <!-- Create Dialog -->
    <Dialog v-model:visible="showCreate" header="Open Dispute" :modal="true" :style="{ width: '480px' }">
      <div class="space-y-3 pt-2">
        <InputText v-model="createForm.paymentId" class="w-full" placeholder="Payment ID (UUID)" />
        <InputText v-model="createForm.providerDisputeRef" class="w-full" placeholder="Provider dispute reference" />
        <InputText v-model.number="createForm.amount" class="w-full" placeholder="Amount (in cents, e.g. 10000)" type="number" />
        <InputText v-model="createForm.reason" class="w-full" placeholder="Reason" />
        <Textarea  v-model="createForm.notes" class="w-full" rows="2" placeholder="Notes..." />
        <div class="flex justify-end gap-2">
          <Button label="Cancel" text @click="showCreate = false" />
          <Button label="Open" @click="doCreate" />
        </div>
      </div>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { disputeApi } from '@/api/disputes'
import type { DisputeResponse, DisputeStatus } from '@/types'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import Button from 'primevue/button'
import Tag from 'primevue/tag'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Textarea from 'primevue/textarea'
import Select from 'primevue/select'

const items        = ref<DisputeResponse[]>([])
const loading      = ref(false)
const total        = ref(0)
const page         = ref(0)
const statusFilter = ref<DisputeStatus | null>(null)
const showCreate   = ref(false)
const showDetail   = ref(false)
const editing      = ref(false)
const selected     = ref<DisputeResponse | null>(null)
const createForm   = ref({ paymentId: '', providerDisputeRef: '', amount: 0, reason: '', notes: '' })
const updateForm   = ref({ status: '' as DisputeStatus, notes: '' })

const statusOptions = [
  { label: 'Open',             value: 'OPEN'             },
  { label: 'Evidence Req.',    value: 'EVIDENCE_REQUIRED'},
  { label: 'Under Review',     value: 'UNDER_REVIEW'     },
  { label: 'Won',              value: 'WON'              },
  { label: 'Lost',             value: 'LOST'             },
  { label: 'Closed',           value: 'CLOSED'           }
]

async function load(p = 0) {
  loading.value = true; page.value = p
  try {
    const params: Record<string, unknown> = { page: p, size: 20 }
    if (statusFilter.value) params.status = statusFilter.value
    const res = await disputeApi.list(params)
    items.value = res.data.data.content; total.value = res.data.data.totalElements
  } finally { loading.value = false }
}

function onPage(e: { page: number }) { load(e.page) }

function selectDispute(d: DisputeResponse, edit = false) {
  selected.value = d; showDetail.value = true; editing.value = edit
  updateForm.value.status = d.status; updateForm.value.notes = d.notes || ''
}

async function doCreate() {
  await disputeApi.create(createForm.value); showCreate.value = false; load(0)
}

async function doUpdate() {
  if (!selected.value) return
  await disputeApi.updateStatus(selected.value.id, updateForm.value.status, updateForm.value.notes)
  showDetail.value = false; load(page.value)
}

function disputeSeverity(s: string) {
  return { OPEN: 'info', EVIDENCE_REQUIRED: 'warn', UNDER_REVIEW: 'warn', WON: 'success', LOST: 'danger', CLOSED: 'secondary' }[s] ?? 'info'
}

function isOverdue(due?: string) {
  return due ? new Date(due) < new Date() : false
}

onMounted(() => load(0))
</script>
