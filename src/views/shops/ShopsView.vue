<template>
  <div>
    <div class="flex items-center justify-between mb-6">
      <div>
        <h1 class="text-2xl font-bold text-slate-800">Shops</h1>
        <p class="text-slate-500 text-sm mt-0.5">{{ total }} shops total</p>
      </div>
      <Button label="Create Shop" icon="pi pi-plus" @click="openCreate" />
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
        <Column field="displayName" header="Display Name" />
        <Column header="Merchant">
          <template #body="{ data }">
            <button
              class="text-blue-600 hover:text-blue-800 hover:underline text-sm font-medium text-left transition-colors"
              @click.stop="router.push(`/merchants/${data.merchantId}`)"
            >{{ data.merchantName }}</button>
          </template>
        </Column>
        <Column field="signingKeyMasked" header="Signing Key" style="width:200px">
          <template #body="{ data }">
            <code class="text-xs bg-slate-100 px-2 py-0.5 rounded font-mono">{{ data.signingKeyMasked }}</code>
          </template>
        </Column>
        <Column header="Status" style="width:110px">
          <template #body="{ data }">
            <Tag :value="data.status" :severity="data.status === 'ACTIVE' ? 'success' : 'warn'" />
          </template>
        </Column>
        <Column header="Actions" style="width:130px">
          <template #body="{ data }">
            <div class="flex gap-1">
              <Button icon="pi pi-eye" text rounded size="small" v-tooltip="'Detail'"
                      @click="router.push(`/shops/${data.id}`)" />
              <Button :icon="data.status === 'ACTIVE' ? 'pi pi-ban' : 'pi pi-check'"
                      :severity="data.status === 'ACTIVE' ? 'danger' : 'success'"
                      text rounded size="small" @click="toggleStatus(data)" />
            </div>
          </template>
        </Column>
        <template #empty><div class="text-center py-12 text-slate-400">No shops found</div></template>
      </DataTable>
    </div>

    <!-- Create Dialog -->
    <Dialog v-model:visible="showCreate" header="Create Shop" :modal="true" :style="{ width: '560px' }">
      <form class="pt-2" @submit.prevent="handleCreate">
        <div class="grid grid-cols-2 gap-4">
          <div class="col-span-2 flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Merchant ID *</label>
            <InputText v-model="form.merchantId" placeholder="UUID of the merchant" required />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Name *</label>
            <InputText v-model="form.name" required />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Display Name</label>
            <InputText v-model="form.displayName" />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Shop URL</label>
            <InputText v-model="form.url" placeholder="https://..." />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Address Country (ISO 2)</label>
            <InputText v-model="form.addressCountry" maxlength="2" placeholder="US" />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Return URL</label>
            <InputText v-model="form.returnUrl" placeholder="https://..." />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Webhook URL</label>
            <InputText v-model="form.webhookUrl" placeholder="https://..." />
          </div>
        </div>
        <div class="flex justify-end gap-2 pt-4">
          <Button label="Cancel" severity="secondary" text @click="showCreate = false" />
          <Button label="Create" type="submit" :loading="saving" />
        </div>
      </form>
    </Dialog>

    <!-- One-time Signing Key Dialog -->
    <Dialog v-model:visible="showKey" header="Signing Key Generated" :modal="true" :style="{ width: '500px' }">
      <Message severity="warn" :closable="false" class="mb-4">
        This key will not be shown again. Copy and store it securely.
      </Message>
      <div class="bg-slate-900 rounded-lg p-4 font-mono text-sm text-green-400 break-all">{{ newKey }}</div>
      <template #footer><Button label="I copied the key" @click="showKey = false" /></template>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useToast } from 'primevue/usetoast'
import { shopApi } from '@/api/shops'
import type { ShopResponse } from '@/types'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import Dialog from 'primevue/dialog'
import Tag from 'primevue/tag'
import Message from 'primevue/message'

const router = useRouter()
const toast  = useToast()
const items  = ref<ShopResponse[]>([])
const total  = ref(0); const loading = ref(false); const saving = ref(false)
const showCreate = ref(false); const showKey = ref(false); const newKey = ref('')
const page = ref(0); const pageSize = ref(20); const search = ref('')
const statusFilter = ref<string | null>(null)
const statusOptions = [{ label: 'Active', value: 'ACTIVE' }, { label: 'Inactive', value: 'INACTIVE' }]

const form = reactive({ merchantId: '', name: '', displayName: '', url: '', addressCountry: '', returnUrl: '', webhookUrl: '' })

async function load(p = page.value) {
  page.value = p; loading.value = true
  try {
    const { data } = await shopApi.list({ page: p, size: pageSize.value, search: search.value || undefined, status: statusFilter.value || undefined })
    items.value = data.data.content; total.value = data.data.totalElements
  } finally { loading.value = false }
}

function onPage(e: any) { pageSize.value = e.rows; load(e.page) }
function openCreate() {
  Object.assign(form, { merchantId: '', name: '', displayName: '', url: '', addressCountry: '', returnUrl: '', webhookUrl: '' })
  showCreate.value = true
}

async function handleCreate() {
  saving.value = true
  try {
    const { data } = await shopApi.create({ merchantId: form.merchantId, name: form.name, displayName: form.displayName || undefined, url: form.url || undefined, addressCountry: form.addressCountry || undefined, returnUrl: form.returnUrl || undefined, webhookUrl: form.webhookUrl || undefined })
    showCreate.value = false
    if (data.data.signingKeyPlaintext) { newKey.value = data.data.signingKeyPlaintext; showKey.value = true }
    toast.add({ severity: 'success', summary: 'Shop created', life: 3000 }); load(0)
  } catch (e: any) {
    toast.add({ severity: 'error', summary: e?.response?.data?.message ?? 'Error', life: 4000 })
  } finally { saving.value = false }
}

async function toggleStatus(s: ShopResponse) {
  const next = s.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'
  try { await shopApi.updateStatus(s.id, next); s.status = next as any } catch {}
}

onMounted(() => load())
</script>
