<template>
  <div>
    <div class="flex items-center justify-between mb-6">
      <div>
        <h1 class="text-2xl font-bold text-slate-800">Merchants</h1>
        <p class="text-slate-500 text-sm mt-0.5">{{ total }} merchants total</p>
      </div>
      <Button label="Create Merchant" icon="pi pi-plus" @click="openCreate" />
    </div>

    <div class="flex gap-3 mb-4">
      <InputText v-model="search" placeholder="Search by name..." class="w-72" @keyup.enter="load(0)" />
      <Select v-model="statusFilter" :options="statusOptions" option-label="label" option-value="value"
              placeholder="All statuses" class="w-44" @change="load(0)" show-clear />
      <Button icon="pi pi-refresh" text @click="load(0)" />
    </div>

    <div class="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <DataTable :value="items" :loading="loading" :rows="pageSize" :total-records="total" lazy paginator @page="onPage">
        <Column field="name" header="Name" />
        <Column field="registryName" header="Registry Name" />
        <Column field="registrationFlow" header="Reg. Flow" style="width:150px">
          <template #body="{ data }"><Tag :value="data.registrationFlow" severity="info" /></template>
        </Column>
        <Column field="country" header="Country" style="width:80px" />
        <Column field="baseCurrency" header="Currency" style="width:80px" />
        <Column header="Status" style="width:110px">
          <template #body="{ data }"><Tag :value="data.status" :severity="statusSeverity(data.status)" /></template>
        </Column>
        <Column header="Actions" style="width:120px">
          <template #body="{ data }">
            <div class="flex gap-1">
              <Button icon="pi pi-pencil" text rounded size="small" v-tooltip="'Edit'" @click="openEdit(data)" />
              <Button icon="pi pi-list-check" text rounded size="small" v-tooltip="'Onboarding'" @click="openOnboarding(data)" />
              <Button :icon="data.status === 'ACTIVE' ? 'pi pi-ban' : 'pi pi-check'"
                      :severity="data.status !== 'DISABLED' ? 'danger' : 'success'"
                      text rounded size="small" @click="toggleStatus(data)" />
            </div>
          </template>
        </Column>
        <template #empty><div class="text-center py-12 text-slate-400">No merchants found</div></template>
      </DataTable>
    </div>

    <Dialog v-model:visible="showForm" :header="editItem ? 'Edit Merchant' : 'Create Merchant'"
            :modal="true" :style="{ width: '600px' }">
      <form class="pt-2" @submit.prevent="handleSubmit">
        <div class="grid grid-cols-2 gap-4">
          <div class="col-span-2 flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Company Name *</label>
            <InputText v-model="form.name" required />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Registration Flow *</label>
            <Select v-model="form.registrationFlow" :options="regFlowOptions"
                    option-label="label" option-value="value" required />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Registry Name *</label>
            <InputText v-model="form.registryName" required />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Registration Date</label>
            <InputText v-model="form.registrationDate" placeholder="YYYY-MM-DD" />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Registered Country (ISO 2)</label>
            <InputText v-model="form.country" maxlength="2" placeholder="US" />
          </div>
          <div class="col-span-2 flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Registered Address</label>
            <InputText v-model="form.registeredAddress" />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Business Email</label>
            <InputText v-model="form.businessEmail" type="email" />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Base Currency</label>
            <InputText v-model="form.baseCurrency" maxlength="3" placeholder="USD" />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Website URL</label>
            <InputText v-model="form.websiteUrl" />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">MCC (4 digits)</label>
            <InputText v-model="form.mcc" maxlength="4" placeholder="5411" />
          </div>
        </div>
        <div class="flex justify-end gap-2 pt-4">
          <Button label="Cancel" severity="secondary" text @click="showForm = false" />
          <Button :label="editItem ? 'Save' : 'Create'" type="submit" :loading="saving" />
        </div>
      </form>
    </Dialog>

    <!-- Onboarding dialog -->
    <Dialog v-model:visible="showOnboarding"
            :header="onboardingMerchant?.name + ' — Onboarding'"
            :modal="true"
            :style="{ width: '580px', maxHeight: '85vh' }"
            :draggable="false">
      <div class="pt-2 overflow-y-auto max-h-[70vh]">
        <MerchantOnboardingPanel
          v-if="onboardingMerchant"
          :merchant="onboardingMerchant"
          @updated="m => { onboardingMerchant = m; load() }"
        />
      </div>
    </Dialog>

  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { useToast } from 'primevue/usetoast'
import { merchantApi } from '@/api/merchants'
import type { MerchantResponse } from '@/types'
import MerchantOnboardingPanel from './MerchantOnboardingPanel.vue'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import Dialog from 'primevue/dialog'
import Tag from 'primevue/tag'

const toast  = useToast()
const items  = ref<MerchantResponse[]>([])
const total  = ref(0)
const loading = ref(false)
const saving  = ref(false)
const showForm = ref(false)
const editItem = ref<MerchantResponse | null>(null)
const page     = ref(0)
const pageSize = ref(20)
const search   = ref('')
const statusFilter = ref<string | null>(null)

const statusOptions = [
  { label: 'Active', value: 'ACTIVE' }, { label: 'Inactive', value: 'INACTIVE' }, { label: 'Disabled', value: 'DISABLED' }
]
const regFlowOptions = [
  { label: 'Individual',      value: 'INDIVIDUAL'      },
  { label: 'Corporate',       value: 'CORPORATE'       },
  { label: 'Sole Proprietor', value: 'SOLE_PROPRIETOR' },
  { label: 'Partnership',     value: 'PARTNERSHIP'     }
]

const form = reactive({
  name: '', registrationFlow: '' as any, registryName: '', registrationDate: '',
  country: '', registeredAddress: '', businessEmail: '', baseCurrency: 'USD', websiteUrl: '', mcc: ''
})

function statusSeverity(s: string) {
  return s === 'ACTIVE' ? 'success' : s === 'INACTIVE' ? 'warn' : 'danger'
}

async function load(p = page.value) {
  page.value = p; loading.value = true
  try {
    const { data } = await merchantApi.list({ page: p, size: pageSize.value, search: search.value || undefined, status: statusFilter.value || undefined })
    items.value = data.data.content; total.value = data.data.totalElements
  } finally { loading.value = false }
}

function onPage(e: any) { pageSize.value = e.rows; load(e.page) }

function openCreate() {
  editItem.value = null
  Object.assign(form, { name: '', registrationFlow: '', registryName: '', registrationDate: '', country: '', registeredAddress: '', businessEmail: '', baseCurrency: 'USD', websiteUrl: '', mcc: '' })
  showForm.value = true
}

const showOnboarding    = ref(false)
const onboardingMerchant = ref<MerchantResponse | null>(null)

function openOnboarding(m: MerchantResponse) {
  onboardingMerchant.value = m
  showOnboarding.value     = true
}

function openEdit(item: MerchantResponse) {
  editItem.value = item
  Object.assign(form, { name: item.name, registrationFlow: item.registrationFlow || '', registryName: item.registryName || '', registrationDate: item.registrationDate || '', country: item.country || '', registeredAddress: item.registeredAddress || '', businessEmail: item.businessEmail || '', baseCurrency: item.baseCurrency || 'USD', websiteUrl: item.websiteUrl || '', mcc: item.mcc || '' })
  showForm.value = true
}

async function handleSubmit() {
  saving.value = true
  try {
    await merchantApi.create({ name: form.name, registrationFlow: form.registrationFlow, registryName: form.registryName, registrationDate: form.registrationDate || undefined, country: form.country || undefined, registeredAddress: form.registeredAddress || undefined, businessEmail: form.businessEmail || undefined, baseCurrency: form.baseCurrency || undefined, websiteUrl: form.websiteUrl || undefined, mcc: form.mcc || undefined })
    showForm.value = false; toast.add({ severity: 'success', summary: 'Merchant saved', life: 3000 }); load(0)
  } catch (e: any) {
    toast.add({ severity: 'error', summary: e?.response?.data?.message ?? 'Error', life: 4000 })
  } finally { saving.value = false }
}

async function toggleStatus(m: MerchantResponse) {
  const next = m.status === 'ACTIVE' ? 'INACTIVE' : m.status === 'INACTIVE' ? 'DISABLED' : 'ACTIVE'
  try { await merchantApi.updateStatus(m.id, next); m.status = next as any } catch {}
}

onMounted(() => load())
</script>
