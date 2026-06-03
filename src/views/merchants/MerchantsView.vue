<template>
  <div>
    <!-- Header -->
    <div class="flex items-center justify-between mb-6">
      <div>
        <h1 class="text-2xl font-bold text-slate-800">Merchants</h1>
        <p class="text-slate-500 text-sm mt-0.5">{{ total }} merchants total</p>
      </div>
      <Button label="Create Merchant" icon="pi pi-plus" @click="openCreate" />
    </div>

    <!-- Filters -->
    <div class="flex gap-3 mb-4">
      <InputText v-model="search" placeholder="Search by name..." class="w-72" @keyup.enter="load(0)" />
      <Select v-model="statusFilter" :options="statusOptions" option-label="label" option-value="value"
              placeholder="All statuses" class="w-44" @change="load(0)" />
      <Button icon="pi pi-refresh" text @click="load(0)" />
    </div>

    <!-- Table -->
    <div class="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <DataTable
        :value="items"
        :loading="loading"
        :rows="pageSize"
        :total-records="total"
        lazy
        paginator
        :rows-per-page-options="[20, 50, 100]"
        @page="onPage"
      >
        <Column field="name" header="Name" />
        <Column field="country" header="Country" style="width: 80px" />
        <Column field="contactEmail" header="Email" />
        <Column header="Status" style="width: 110px">
          <template #body="{ data }">
            <Tag :value="data.status" :severity="data.status === 'ACTIVE' ? 'success' : 'danger'" />
          </template>
        </Column>
        <Column header="Created" style="width: 140px">
          <template #body="{ data }">{{ formatDate(data.createdAt) }}</template>
        </Column>
        <Column header="Actions" style="width: 130px">
          <template #body="{ data }">
            <div class="flex gap-1">
              <Button
                :icon="data.status === 'ACTIVE' ? 'pi pi-ban' : 'pi pi-check'"
                :severity="data.status === 'ACTIVE' ? 'danger' : 'success'"
                text rounded size="small"
                v-tooltip="data.status === 'ACTIVE' ? 'Disable' : 'Enable'"
                @click="toggleStatus(data)"
              />
            </div>
          </template>
        </Column>
        <template #empty>
          <div class="text-center py-12 text-slate-400">No merchants found</div>
        </template>
      </DataTable>
    </div>

    <!-- Create Dialog -->
    <Dialog v-model:visible="showCreate" header="Create Merchant" :modal="true" :style="{ width: '480px' }">
      <form class="space-y-4 pt-2" @submit.prevent="handleCreate">
        <div class="grid grid-cols-2 gap-4">
          <div class="col-span-2 flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Company Name *</label>
            <InputText v-model="form.name" placeholder="Acme Corp" required />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Country * (ISO 2)</label>
            <InputText v-model="form.country" placeholder="US" maxlength="2" required />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Registration No</label>
            <InputText v-model="form.registrationNo" placeholder="Optional" />
          </div>
          <div class="col-span-2 flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Contact Email *</label>
            <InputText v-model="form.contactEmail" type="email" placeholder="billing@acme.com" required />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Phone</label>
            <InputText v-model="form.contactPhone" placeholder="+1 555 0100" />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">MCC (4 digits)</label>
            <InputText v-model="form.mcc" placeholder="5411" maxlength="4" />
          </div>
          <div class="col-span-2 flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Website URL</label>
            <InputText v-model="form.websiteUrl" placeholder="https://acme.com" />
          </div>
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <Button label="Cancel" severity="secondary" text @click="showCreate = false" />
          <Button label="Create" type="submit" :loading="saving" />
        </div>
      </form>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { useToast } from 'primevue/usetoast'
import { merchantApi } from '@/api/merchants'
import type { MerchantResponse } from '@/types'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import Dialog from 'primevue/dialog'
import Tag from 'primevue/tag'

const toast     = useToast()
const items     = ref<MerchantResponse[]>([])
const total     = ref(0)
const loading   = ref(false)
const saving    = ref(false)
const showCreate= ref(false)
const page      = ref(0)
const pageSize  = ref(20)
const search    = ref('')
const statusFilter = ref<string | null>(null)

const statusOptions = [
  { label: 'Active',   value: 'ACTIVE'   },
  { label: 'Disabled', value: 'DISABLED' }
]

const form = reactive({
  name: '', country: '', contactEmail: '', registrationNo: '',
  contactPhone: '', websiteUrl: '', mcc: ''
})

async function load(p = page.value) {
  page.value = p
  loading.value = true
  try {
    const { data } = await merchantApi.list({
      page: p, size: pageSize.value,
      search: search.value || undefined,
      status: statusFilter.value || undefined
    })
    items.value = data.data.content
    total.value = data.data.totalElements
  } finally {
    loading.value = false
  }
}

function onPage(event: any) {
  pageSize.value = event.rows
  load(event.page)
}

function openCreate() {
  Object.assign(form, { name: '', country: '', contactEmail: '', registrationNo: '', contactPhone: '', websiteUrl: '', mcc: '' })
  showCreate.value = true
}

async function handleCreate() {
  saving.value = true
  try {
    await merchantApi.create({
      name: form.name, country: form.country.toUpperCase(),
      contactEmail: form.contactEmail,
      registrationNo: form.registrationNo || undefined,
      contactPhone:   form.contactPhone   || undefined,
      websiteUrl:     form.websiteUrl     || undefined,
      mcc:            form.mcc            || undefined
    })
    showCreate.value = false
    toast.add({ severity: 'success', summary: 'Merchant created', life: 3000 })
    load(0)
  } catch (e: any) {
    toast.add({ severity: 'error', summary: e?.response?.data?.message ?? 'Error', life: 4000 })
  } finally {
    saving.value = false
  }
}

async function toggleStatus(merchant: MerchantResponse) {
  const next = merchant.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE'
  try {
    await merchantApi.updateStatus(merchant.id, next)
    merchant.status = next
    toast.add({ severity: 'success', summary: `Merchant ${next.toLowerCase()}`, life: 2000 })
  } catch {
    toast.add({ severity: 'error', summary: 'Failed to update status', life: 3000 })
  }
}

function formatDate(d: string) {
  return new Date(d).toLocaleDateString()
}

onMounted(() => load())
</script>
