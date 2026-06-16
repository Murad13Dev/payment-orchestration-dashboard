<template>
  <div v-if="provider">
    <!-- Header -->
    <div class="flex items-center gap-4 mb-6">
      <Button icon="pi pi-arrow-left" text rounded @click="router.push('/business-entities')" />
      <div class="flex-1">
        <div class="flex items-center gap-3">
          <ProviderLogo :brand="provider.name" size="md" />
          <h1 class="text-2xl font-bold" style="color:#f1f5f9">{{ provider.name }}</h1>
          <Tag :value="provider.status" :severity="statusSev(provider.status)" />
        </div>
        <p class="text-xs mt-0.5" style="color:#475569">{{ provider.registryName }}</p>
      </div>
      <Button
        :label="provider.status === 'ACTIVE' ? 'Deactivate' : 'Activate'"
        :severity="provider.status === 'ACTIVE' ? 'danger' : 'success'"
        outlined size="small" :loading="toggling" @click="toggleStatus"
      />
      <Button label="Edit" icon="pi pi-pencil" outlined size="small" @click="openEdit" />
    </div>

    <Tabs v-model:value="activeTab">
      <TabList>
        <Tab value="0">Overview</Tab>
        <Tab value="1">Terminals</Tab>
      </TabList>

      <TabPanels>

        <!-- ── Overview ── -->
        <TabPanel value="0">
          <div class="max-w-xl space-y-4">
            <div class="rounded-xl p-5" style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08)">
              <h3 class="font-semibold mb-4" style="color:#cbd5e1">General</h3>
              <div class="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
                <div><span style="color:#475569">Registry Name: </span><span class="font-medium" style="color:#cbd5e1">{{ provider.registryName || '—' }}</span></div>
                <div><span style="color:#475569">Reg. Flow: </span><span class="font-medium" style="color:#cbd5e1">{{ provider.registrationFlow || '—' }}</span></div>
                <div><span style="color:#475569">Reg. Date: </span><span class="font-medium" style="color:#cbd5e1">{{ provider.registrationDate || '—' }}</span></div>
                <div><span style="color:#475569">Country: </span><span class="font-medium" style="color:#cbd5e1">{{ provider.country || '—' }}</span></div>
                <div><span style="color:#475569">Currency: </span><span class="font-medium font-mono" style="color:#cbd5e1">{{ provider.baseCurrency || '—' }}</span></div>
                <div class="col-span-2"><span style="color:#475569">Address: </span><span class="font-medium" style="color:#cbd5e1">{{ provider.registeredAddress || '—' }}</span></div>
              </div>
            </div>
            <div class="rounded-xl p-5" style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08)">
              <h3 class="font-semibold mb-4" style="color:#cbd5e1">Contact</h3>
              <div class="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
                <div><span style="color:#475569">Business Email: </span><span class="font-medium" style="color:#cbd5e1">{{ provider.businessEmail || '—' }}</span></div>
                <div><span style="color:#475569">Contact Email: </span><span class="font-medium" style="color:#cbd5e1">{{ provider.contactEmail || '—' }}</span></div>
                <div><span style="color:#475569">Phone: </span><span class="font-medium font-mono" style="color:#cbd5e1">{{ provider.contactPhone || '—' }}</span></div>
              </div>
            </div>
          </div>
        </TabPanel>

        <!-- ── Terminals ── -->
        <TabPanel value="1">
          <div class="overflow-hidden" style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:14px">
            <DataTable :value="terminals" :loading="loadingTerminals" row-hover class="cursor-pointer"
                       @row-click="e => router.push(`/terminals/${e.data.id}`)">
              <Column header="Terminal" style="min-width:200px">
                <template #body="{ data }">
                  <div class="flex items-center gap-2.5">
                    <ProviderLogo :brand="data.providerBrand" size="sm" />
                    <span class="text-sm font-semibold" style="color:#f1f5f9">{{ data.name }}</span>
                  </div>
                </template>
              </Column>
              <Column field="providerBrand" header="Brand" style="width:130px" />
              <Column header="Status" style="width:100px">
                <template #body="{ data }">
                  <Tag :value="data.status" :severity="data.status === 'ACTIVE' ? 'success' : 'danger'" />
                </template>
              </Column>
              <Column header="Created" style="width:110px">
                <template #body="{ data }"><span class="text-xs" style="color:#475569">{{ fmtDate(data.createdAt) }}</span></template>
              </Column>
              <Column header="" style="width:40px">
                <template #body><i class="pi pi-angle-right" style="color:#1e293b" /></template>
              </Column>
              <template #empty><div class="text-center py-8" style="color:#475569">No terminals</div></template>
            </DataTable>
          </div>
        </TabPanel>

      </TabPanels>
    </Tabs>

    <!-- Edit Dialog -->
    <Dialog v-model:visible="showEdit" header="Edit Provider" :modal="true" :style="{ width: '560px' }">
      <form class="pt-2" @submit.prevent="saveEdit">
        <div class="grid grid-cols-2 gap-4">
          <div class="col-span-2 flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Company Name *</label>
            <InputText v-model="editForm.name" required />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Registry Name</label>
            <InputText v-model="editForm.registryName" />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Country (ISO 2)</label>
            <InputText v-model="editForm.country" maxlength="2" placeholder="US" />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Base Currency</label>
            <InputText v-model="editForm.baseCurrency" maxlength="3" placeholder="USD" />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Business Email</label>
            <InputText v-model="editForm.businessEmail" type="email" />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Contact Email</label>
            <InputText v-model="editForm.contactEmail" type="email" />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Phone</label>
            <InputText v-model="editForm.contactPhone" />
          </div>
          <div class="col-span-2 flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Registered Address</label>
            <InputText v-model="editForm.registeredAddress" />
          </div>
        </div>
        <div class="flex justify-end gap-2 pt-4">
          <Button label="Cancel" severity="secondary" text @click="showEdit = false" />
          <Button label="Save" type="submit" :loading="saving" />
        </div>
      </form>
    </Dialog>
  </div>

  <div v-else-if="loading" class="flex justify-center py-20">
    <i class="pi pi-spin pi-spinner text-3xl text-slate-400" />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from 'primevue/usetoast'
import { providerApi } from '@/api/providers'
import { businessEntityApi } from '@/api/businessEntities'
import { terminalApi } from '@/api/terminals'
import type { ProviderResponse, TerminalResponse } from '@/types'
import Tabs         from 'primevue/tabs'
import TabList      from 'primevue/tablist'
import Tab          from 'primevue/tab'
import TabPanels    from 'primevue/tabpanels'
import TabPanel     from 'primevue/tabpanel'
import Button       from 'primevue/button'
import Tag          from 'primevue/tag'
import DataTable    from 'primevue/datatable'
import Column       from 'primevue/column'
import Dialog       from 'primevue/dialog'
import InputText    from 'primevue/inputtext'
import ProviderLogo from '@/components/ProviderLogo.vue'

const route  = useRoute()
const router = useRouter()
const toast  = useToast()

const providerId = route.params.id as string
const provider   = ref<ProviderResponse | null>(null)
const loading    = ref(true)
const toggling   = ref(false)
const saving     = ref(false)
const activeTab  = ref('0')
const showEdit   = ref(false)

const terminals        = ref<TerminalResponse[]>([])
const loadingTerminals = ref(false)

const editForm = reactive({
  name: '', registryName: '', country: '', baseCurrency: '',
  businessEmail: '', contactEmail: '', contactPhone: '',
  registeredAddress: ''
})

async function load() {
  loading.value = true
  try {
    const { data } = await providerApi.getById(providerId)
    provider.value = data.data
  } finally { loading.value = false }
}

async function loadTerminals() {
  loadingTerminals.value = true
  try {
    const { data } = await terminalApi.list({ providerId, size: 100 })
    terminals.value = data.data.content
  } finally { loadingTerminals.value = false }
}

async function toggleStatus() {
  if (!provider.value) return
  toggling.value = true
  const next = provider.value.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'
  try {
    const { data } = await providerApi.updateStatus(providerId, next)
    provider.value = data.data
    toast.add({ severity: 'success', summary: next === 'ACTIVE' ? 'Activated' : 'Deactivated', life: 2000 })
  } finally { toggling.value = false }
}

function openEdit() {
  if (!provider.value) return
  Object.assign(editForm, {
    name: provider.value.name,
    registryName: provider.value.registryName || '',
    country: provider.value.country || '',
    baseCurrency: provider.value.baseCurrency || '',
    businessEmail: provider.value.businessEmail || '',
    contactEmail: provider.value.contactEmail || '',
    contactPhone: provider.value.contactPhone || '',
    registeredAddress: provider.value.registeredAddress || ''
  })
  showEdit.value = true
}

async function saveEdit() {
  if (!provider.value) return
  saving.value = true
  try {
    await businessEntityApi.update(provider.value.businessEntityId, {
      name: editForm.name,
      registryName: editForm.registryName || undefined,
      country: editForm.country || undefined,
      baseCurrency: editForm.baseCurrency || undefined,
      businessEmail: editForm.businessEmail || undefined,
      contactEmail: editForm.contactEmail || undefined,
      contactPhone: editForm.contactPhone || undefined,
      registeredAddress: editForm.registeredAddress || undefined,
    })
    const p = await providerApi.getById(providerId)
    provider.value = p.data.data
    showEdit.value = false
    toast.add({ severity: 'success', summary: 'Saved', life: 2000 })
  } catch (e: any) {
    toast.add({ severity: 'error', summary: e?.response?.data?.message ?? 'Error', life: 4000 })
  } finally { saving.value = false }
}

function statusSev(s: string) {
  return { ACTIVE: 'success', INACTIVE: 'warn', DISABLED: 'danger' }[s] ?? 'secondary'
}

function fmtDate(iso?: string) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

watch(activeTab, tab => {
  if (tab === '1' && terminals.value.length === 0) loadTerminals()
})

onMounted(load)
</script>
