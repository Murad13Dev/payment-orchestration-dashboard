<template>
  <div v-if="merchant">
    <!-- Header -->
    <div class="flex items-center gap-4 mb-6">
      <Button icon="pi pi-arrow-left" text rounded @click="router.push('/business-entities')" />
      <div class="flex-1">
        <div class="flex items-center gap-3">
          <h1 class="text-2xl font-bold" style="color:#f1f5f9">{{ merchant.name }}</h1>
          <Tag :value="merchant.status" :severity="statusSev(merchant.status)" />
        </div>
        <p class="text-xs mt-0.5" style="color:#475569">{{ merchant.registryName }}</p>
      </div>
      <Button
        :label="merchant.status === 'ACTIVE' ? 'Deactivate' : 'Activate'"
        :severity="merchant.status === 'ACTIVE' ? 'danger' : 'success'"
        outlined size="small" :loading="toggling" @click="toggleStatus"
      />
      <Button label="Edit" icon="pi pi-pencil" outlined size="small" @click="openEdit" />
    </div>

    <Tabs v-model:value="activeTab">
      <TabList>
        <Tab value="0">Overview</Tab>
        <Tab value="1">Shops</Tab>
      </TabList>

      <TabPanels>

        <!-- ── Overview ── -->
        <TabPanel value="0">
          <div class="max-w-xl space-y-4">
            <div class="rounded-xl p-5" style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08)">
              <h3 class="font-semibold mb-4" style="color:#cbd5e1">General</h3>
              <div class="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
                <div><span style="color:#475569">Registry Name: </span><span class="font-medium" style="color:#cbd5e1">{{ merchant.registryName || '—' }}</span></div>
                <div><span style="color:#475569">Reg. Flow: </span><span class="font-medium" style="color:#cbd5e1">{{ merchant.registrationFlow || '—' }}</span></div>
                <div><span style="color:#475569">Reg. Date: </span><span class="font-medium" style="color:#cbd5e1">{{ merchant.registrationDate || '—' }}</span></div>
                <div><span style="color:#475569">Country: </span><span class="font-medium" style="color:#cbd5e1">{{ merchant.country || '—' }}</span></div>
                <div><span style="color:#475569">Currency: </span><span class="font-medium font-mono" style="color:#cbd5e1">{{ merchant.baseCurrency || '—' }}</span></div>
                <div class="col-span-2"><span style="color:#475569">Address: </span><span class="font-medium" style="color:#cbd5e1">{{ merchant.registeredAddress || '—' }}</span></div>
              </div>
            </div>
            <div class="rounded-xl p-5" style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08)">
              <h3 class="font-semibold mb-4" style="color:#cbd5e1">Contact</h3>
              <div class="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
                <div><span style="color:#475569">Business Email: </span><span class="font-medium" style="color:#cbd5e1">{{ merchant.businessEmail || '—' }}</span></div>
                <div><span style="color:#475569">Contact Email: </span><span class="font-medium" style="color:#cbd5e1">{{ merchant.contactEmail || '—' }}</span></div>
                <div><span style="color:#475569">Phone: </span><span class="font-medium font-mono" style="color:#cbd5e1">{{ merchant.contactPhone || '—' }}</span></div>
              </div>
            </div>
          </div>
        </TabPanel>

        <!-- ── Shops ── -->
        <TabPanel value="1">
          <div class="overflow-hidden" style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:14px">
            <DataTable :value="shops" :loading="loadingShops" row-hover class="cursor-pointer"
                       @row-click="e => router.push(`/shops/${e.data.id}`)">
              <Column field="name" header="Name" />
              <Column field="displayName" header="Display Name" style="width:180px">
                <template #body="{ data }"><span class="text-sm" style="color:#64748b">{{ data.displayName || '—' }}</span></template>
              </Column>
              <Column field="url" header="URL" style="min-width:160px">
                <template #body="{ data }"><span class="text-xs truncate block max-w-[200px]" style="color:#475569">{{ data.url || '—' }}</span></template>
              </Column>
              <Column header="Status" style="width:100px">
                <template #body="{ data }">
                  <Tag :value="data.status" :severity="data.status === 'ACTIVE' ? 'success' : 'warn'" />
                </template>
              </Column>
              <Column header="Created" style="width:110px">
                <template #body="{ data }"><span class="text-xs" style="color:#475569">{{ fmtDate(data.createdAt) }}</span></template>
              </Column>
              <Column header="" style="width:40px">
                <template #body><i class="pi pi-angle-right" style="color:#1e293b" /></template>
              </Column>
              <template #empty><div class="text-center py-8" style="color:#475569">No shops</div></template>
            </DataTable>
          </div>
        </TabPanel>

      </TabPanels>
    </Tabs>

    <!-- Edit Dialog -->
    <Dialog v-model:visible="showEdit" header="Edit Merchant" :modal="true" :style="{ width: '560px' }">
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
import { merchantApi } from '@/api/merchants'
import { businessEntityApi } from '@/api/businessEntities'
import { shopApi } from '@/api/shops'
import type { MerchantResponse, ShopResponse } from '@/types'
import Tabs      from 'primevue/tabs'
import TabList   from 'primevue/tablist'
import Tab       from 'primevue/tab'
import TabPanels from 'primevue/tabpanels'
import TabPanel  from 'primevue/tabpanel'
import Button    from 'primevue/button'
import Tag       from 'primevue/tag'
import DataTable from 'primevue/datatable'
import Column    from 'primevue/column'
import Dialog    from 'primevue/dialog'
import InputText from 'primevue/inputtext'

const route  = useRoute()
const router = useRouter()
const toast  = useToast()

const merchantId = route.params.id as string
const merchant   = ref<MerchantResponse | null>(null)
const loading    = ref(true)
const toggling   = ref(false)
const saving     = ref(false)
const activeTab  = ref('0')
const showEdit   = ref(false)

const shops        = ref<ShopResponse[]>([])
const loadingShops = ref(false)

const editForm = reactive({
  name: '', registryName: '', country: '', baseCurrency: '',
  businessEmail: '', contactEmail: '', contactPhone: '',
  registeredAddress: ''
})

async function load() {
  loading.value = true
  try {
    const { data } = await merchantApi.getById(merchantId)
    merchant.value = data.data
  } finally { loading.value = false }
}

async function loadShops() {
  loadingShops.value = true
  try {
    const { data } = await shopApi.list({ merchantId, size: 100 })
    shops.value = data.data.content
  } finally { loadingShops.value = false }
}

async function toggleStatus() {
  if (!merchant.value) return
  toggling.value = true
  const next = merchant.value.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'
  try {
    const { data } = await merchantApi.updateStatus(merchantId, next)
    merchant.value = data.data
    toast.add({ severity: 'success', summary: next === 'ACTIVE' ? 'Activated' : 'Deactivated', life: 2000 })
  } finally { toggling.value = false }
}

function openEdit() {
  if (!merchant.value) return
  Object.assign(editForm, {
    name: merchant.value.name,
    registryName: merchant.value.registryName || '',
    country: merchant.value.country || '',
    baseCurrency: merchant.value.baseCurrency || '',
    businessEmail: merchant.value.businessEmail || '',
    contactEmail: merchant.value.contactEmail || '',
    contactPhone: merchant.value.contactPhone || '',
    registeredAddress: merchant.value.registeredAddress || ''
  })
  showEdit.value = true
}

async function saveEdit() {
  if (!merchant.value) return
  saving.value = true
  try {
    const { data } = await businessEntityApi.update(merchant.value.businessEntityId, {
      name: editForm.name,
      registryName: editForm.registryName || undefined,
      country: editForm.country || undefined,
      baseCurrency: editForm.baseCurrency || undefined,
      businessEmail: editForm.businessEmail || undefined,
      contactEmail: editForm.contactEmail || undefined,
      contactPhone: editForm.contactPhone || undefined,
      registeredAddress: editForm.registeredAddress || undefined,
    })
    // businessEntityApi.update returns BusinessEntityResponse; reload the full merchant
    const m = await merchantApi.getById(merchantId)
    merchant.value = m.data.data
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
  if (tab === '1' && shops.value.length === 0) loadShops()
})

onMounted(load)
</script>
