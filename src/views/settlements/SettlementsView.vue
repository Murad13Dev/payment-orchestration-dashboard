<template>
  <div>
    <div class="flex items-center justify-between mb-6">
      <h1 class="text-2xl font-bold text-slate-800">Settlements</h1>
      <Button label="Generate Settlement" icon="pi pi-plus" @click="showGenerate = true" />
    </div>

    <div class="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <DataTable :value="items" :loading="loading" :rows="20" :total-records="total" lazy paginator @page="onPage" data-key="id">
        <Column field="id" header="ID" style="width:180px">
          <template #body="{ data }"><code class="text-xs text-slate-500">{{ data.id.slice(0,8) }}…</code></template>
        </Column>
        <Column field="currency" header="Currency" style="width:80px" />
        <Column header="Status" style="width:120px">
          <template #body="{ data }"><Tag :value="data.status" :severity="settlementSeverity(data.status)" /></template>
        </Column>
        <Column header="Period">
          <template #body="{ data }">{{ formatDate(data.periodFrom) }} – {{ formatDate(data.periodTo) }}</template>
        </Column>
        <Column header="Gross" style="width:120px">
          <template #body="{ data }">{{ fmt(data.totalGrossAmount) }} {{ data.currency }}</template>
        </Column>
        <Column header="Fees" style="width:100px">
          <template #body="{ data }">{{ fmt(data.totalFees) }}</template>
        </Column>
        <Column header="Refunds" style="width:100px">
          <template #body="{ data }">{{ fmt(data.totalRefunds) }}</template>
        </Column>
        <Column header="Net" style="width:120px">
          <template #body="{ data }">
            <span class="font-semibold text-green-700">{{ fmt(data.netAmount) }}</span>
          </template>
        </Column>
        <Column field="paymentCount" header="#" style="width:60px" />
        <Column header="Actions" style="width:160px">
          <template #body="{ data }">
            <div class="flex gap-1">
              <Button v-if="data.status === 'DRAFT'" icon="pi pi-check" size="small" text v-tooltip="'Confirm'"
                      @click="doAction(data.id, 'confirm')" />
              <Button v-if="data.status === 'CONFIRMED'" icon="pi pi-money-bill" size="small" text v-tooltip="'Mark Paid'"
                      severity="success" @click="doAction(data.id, 'mark-paid')" />
              <Button v-if="['DRAFT','CONFIRMED'].includes(data.status)" icon="pi pi-times" size="small"
                      text severity="danger" v-tooltip="'Cancel'" @click="doAction(data.id, 'cancel')" />
              <Button icon="pi pi-download" size="small" text v-tooltip="'Export CSV'" @click="exportCsv(data.id)" />
            </div>
          </template>
        </Column>
        <template #empty><div class="text-center py-12 text-slate-400">No settlements found</div></template>
      </DataTable>
    </div>

    <!-- Generate dialog -->
    <Dialog v-model:visible="showGenerate" header="Generate Settlement" :modal="true" :style="{ width: '480px' }">
      <form class="space-y-4 pt-2" @submit.prevent="generate">
        <div class="grid grid-cols-2 gap-3">
          <div><label class="block text-xs text-slate-500 mb-1">Shop ID</label>
            <InputText v-model="form.shopId" class="w-full" required /></div>
          <div><label class="block text-xs text-slate-500 mb-1">Currency</label>
            <InputText v-model="form.currency" class="w-full" maxlength="3" required /></div>
          <div><label class="block text-xs text-slate-500 mb-1">Period From</label>
            <DatePicker v-model="form.periodFrom" class="w-full" date-format="yy-mm-dd" /></div>
          <div><label class="block text-xs text-slate-500 mb-1">Period To</label>
            <DatePicker v-model="form.periodTo" class="w-full" date-format="yy-mm-dd" /></div>
        </div>
        <div><label class="block text-xs text-slate-500 mb-1">Notes</label>
          <Textarea v-model="form.notes" class="w-full" rows="2" /></div>
        <div class="flex justify-end gap-2 pt-2">
          <Button label="Cancel" text @click="showGenerate = false" />
          <Button label="Generate" type="submit" :loading="saving" />
        </div>
      </form>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { settlementApi } from '@/api/settlements'
import type { SettlementResponse } from '@/types'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import Button from 'primevue/button'
import Tag from 'primevue/tag'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Textarea from 'primevue/textarea'
import DatePicker from 'primevue/datepicker'

const items    = ref<SettlementResponse[]>([])
const loading  = ref(false)
const total    = ref(0)
const page     = ref(0)
const showGenerate = ref(false)
const saving   = ref(false)
const form     = ref({ shopId: '', currency: 'USD', periodFrom: null as Date | null, periodTo: null as Date | null, notes: '' })

async function load(p = 0) {
  loading.value = true; page.value = p
  try {
    const res = await settlementApi.list({ page: p, size: 20 })
    items.value = res.data.data.content; total.value = res.data.data.totalElements
  } finally { loading.value = false }
}

function onPage(e: { page: number }) { load(e.page) }

async function doAction(id: string, action: string) {
  if (action === 'confirm')   await settlementApi.confirm(id)
  if (action === 'mark-paid') await settlementApi.markPaid(id)
  if (action === 'cancel')    await settlementApi.cancel(id)
  load(page.value)
}

async function generate() {
  saving.value = true
  try {
    const data = {
      shopId:     form.value.shopId,
      currency:   form.value.currency.toUpperCase(),
      periodFrom: form.value.periodFrom?.toISOString().slice(0,10),
      periodTo:   form.value.periodTo?.toISOString().slice(0,10),
      notes:      form.value.notes || undefined
    }
    await settlementApi.generate(data)
    showGenerate.value = false
    load(0)
  } finally { saving.value = false }
}

async function exportCsv(id: string) {
  const res = await settlementApi.exportCsv(id)
  const url = URL.createObjectURL(new Blob([res.data]))
  const a = document.createElement('a'); a.href = url; a.download = `settlement-${id}.csv`; a.click()
  URL.revokeObjectURL(url)
}

function settlementSeverity(s: string) {
  return { DRAFT: 'info', CONFIRMED: 'warn', PAID: 'success', CANCELLED: 'secondary' }[s] ?? 'info'
}
function fmt(v: number) { return (v / 100).toFixed(2) }
function formatDate(d: string) { return new Date(d).toLocaleDateString() }

onMounted(() => load(0))
</script>
