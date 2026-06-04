<template>
  <div>
    <div class="flex items-center justify-between mb-6">
      <div>
        <h1 class="text-2xl font-bold text-slate-800">Providers</h1>
        <p class="text-slate-500 text-sm mt-0.5">{{ total }} providers total</p>
      </div>
      <Button label="Create Provider" icon="pi pi-plus" @click="openCreate" />
    </div>

    <div class="flex gap-3 mb-4">
      <Select v-model="typeFilter" :options="typeOptions" option-label="label" option-value="value"
              placeholder="All types" class="w-44" @change="load(0)" show-clear />
      <Select v-model="statusFilter" :options="statusOptions" option-label="label" option-value="value"
              placeholder="All statuses" class="w-44" @change="load(0)" show-clear />
      <Button icon="pi pi-refresh" text @click="load(0)" />
    </div>

    <div class="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <DataTable :value="items" :loading="loading" :rows="pageSize" :total-records="total" lazy paginator @page="onPage">
        <Column field="name" header="Name" />
        <Column field="providerBrand" header="Brand" />
        <Column field="providerType" header="Type" style="width:100px">
          <template #body="{ data }"><Tag :value="data.providerType" severity="info" /></template>
        </Column>
        <Column field="registrationFlow" header="Reg. Flow" style="width:140px">
          <template #body="{ data }"><Tag :value="data.registrationFlow" severity="secondary" /></template>
        </Column>
        <Column field="country" header="Country" style="width:80px" />
        <Column header="Status" style="width:110px">
          <template #body="{ data }"><Tag :value="data.status" :severity="statusSeverity(data.status)" /></template>
        </Column>
        <Column header="Actions" style="width:130px">
          <template #body="{ data }">
            <div class="flex gap-1">
              <Button icon="pi pi-list-check" text rounded size="small"
                      v-tooltip="'Onboarding Checklist'"
                      @click="openChecklist(data)" />
              <Button :icon="data.status !== 'DISABLED' ? 'pi pi-ban' : 'pi pi-check'"
                      :severity="data.status !== 'DISABLED' ? 'danger' : 'success'"
                      text rounded size="small" @click="toggleStatus(data)" />
            </div>
          </template>
        </Column>
        <template #empty><div class="text-center py-12 text-slate-400">No providers found</div></template>
      </DataTable>
    </div>

    <!-- Checklist dialog -->
    <Dialog v-model:visible="showChecklist"
            :header="checklistProvider?.name + ' — Onboarding Checklist'"
            :modal="true"
            :style="{ width: '680px', maxHeight: '85vh' }"
            :draggable="false">
      <div class="pt-2 overflow-y-auto max-h-[70vh]">
        <ProviderChecklistPanel
          v-if="checklistProvider"
          :provider-id="checklistProvider.id"
          @provider-updated="load()"
        />
      </div>
    </Dialog>

    <Dialog v-model:visible="showForm" header="Create Provider" :modal="true" :style="{ width: '600px' }">
      <form class="pt-2" @submit.prevent="handleSubmit">
        <div class="grid grid-cols-2 gap-4">
          <div class="col-span-2 flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Company Name *</label>
            <InputText v-model="form.name" required />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Registration Flow *</label>
            <Select v-model="form.registrationFlow" :options="regFlowOptions" option-label="label" option-value="value" required />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Registry Name *</label>
            <InputText v-model="form.registryName" required />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Provider Type *</label>
            <Select v-model="form.providerType" :options="typeOptions" option-label="label" option-value="value" required />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Provider Brand</label>
            <InputText v-model="form.providerBrand" placeholder="e.g. Stripe, Adyen" />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Country (ISO 2)</label>
            <InputText v-model="form.country" maxlength="2" placeholder="US" />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Base Currency</label>
            <InputText v-model="form.baseCurrency" maxlength="3" placeholder="USD" />
          </div>
          <div class="col-span-2 flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Business Email</label>
            <InputText v-model="form.businessEmail" type="email" />
          </div>
          <div class="col-span-2 flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Registered Address</label>
            <InputText v-model="form.registeredAddress" />
          </div>
        </div>
        <div class="flex justify-end gap-2 pt-4">
          <Button label="Cancel" severity="secondary" text @click="showForm = false" />
          <Button label="Create" type="submit" :loading="saving" />
        </div>
      </form>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { useToast } from 'primevue/usetoast'
import { providerApi } from '@/api/providers'
import type { ProviderResponse } from '@/types'
import ProviderChecklistPanel from './ProviderChecklistPanel.vue'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import Dialog from 'primevue/dialog'
import Tag from 'primevue/tag'

const toast = useToast()
const items           = ref<ProviderResponse[]>([])
const showChecklist   = ref(false)
const checklistProvider = ref<ProviderResponse | null>(null)

function openChecklist(provider: ProviderResponse) {
  checklistProvider.value = provider
  showChecklist.value     = true
}
const total = ref(0); const loading = ref(false); const saving = ref(false)
const showForm = ref(false); const page = ref(0); const pageSize = ref(20)
const typeFilter = ref<string | null>(null); const statusFilter = ref<string | null>(null)

const statusOptions = [
  { label: 'Active', value: 'ACTIVE' }, { label: 'Inactive', value: 'INACTIVE' }, { label: 'Disabled', value: 'DISABLED' }
]
const typeOptions = [
  { label: 'Bank', value: 'BANK' }, { label: 'PSP', value: 'PSP' },
  { label: 'Aggregator', value: 'AGGREGATOR' }, { label: 'Wallet', value: 'WALLET' }
]
const regFlowOptions = [
  { label: 'Individual', value: 'INDIVIDUAL' }, { label: 'Corporate', value: 'CORPORATE' },
  { label: 'Sole Proprietor', value: 'SOLE_PROPRIETOR' }, { label: 'Partnership', value: 'PARTNERSHIP' }
]

const form = reactive({ name: '', registrationFlow: '' as any, registryName: '', country: '', businessEmail: '', registeredAddress: '', baseCurrency: 'USD', providerType: '' as any, providerBrand: '' })

function statusSeverity(s: string) { return s === 'ACTIVE' ? 'success' : s === 'INACTIVE' ? 'warn' : 'danger' }

async function load(p = page.value) {
  page.value = p; loading.value = true
  try {
    const { data } = await providerApi.list({ page: p, size: pageSize.value, status: statusFilter.value || undefined, type: typeFilter.value || undefined })
    items.value = data.data.content; total.value = data.data.totalElements
  } finally { loading.value = false }
}

function onPage(e: any) { pageSize.value = e.rows; load(e.page) }

function openCreate() {
  Object.assign(form, { name: '', registrationFlow: '', registryName: '', country: '', businessEmail: '', registeredAddress: '', baseCurrency: 'USD', providerType: '', providerBrand: '' })
  showForm.value = true
}

async function handleSubmit() {
  saving.value = true
  try {
    await providerApi.create({ name: form.name, registrationFlow: form.registrationFlow, registryName: form.registryName, country: form.country || undefined, businessEmail: form.businessEmail || undefined, registeredAddress: form.registeredAddress || undefined, baseCurrency: form.baseCurrency || undefined, providerType: form.providerType, providerBrand: form.providerBrand || undefined })
    showForm.value = false; toast.add({ severity: 'success', summary: 'Provider created', life: 3000 }); load(0)
  } catch (e: any) {
    toast.add({ severity: 'error', summary: e?.response?.data?.message ?? 'Error', life: 4000 })
  } finally { saving.value = false }
}

async function toggleStatus(p: ProviderResponse) {
  const next = p.status === 'ACTIVE' ? 'INACTIVE' : p.status === 'INACTIVE' ? 'DISABLED' : 'ACTIVE'
  try { await providerApi.updateStatus(p.id, next); p.status = next as any } catch {}
}

onMounted(() => load())
</script>
