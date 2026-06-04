<template>
  <div>
    <div class="flex items-center justify-between mb-6">
      <div>
        <h1 class="text-2xl font-bold text-slate-800">PSP Terminals</h1>
        <p class="text-slate-500 text-sm mt-0.5">{{ total }} terminals total</p>
      </div>
      <Button label="Create Terminal" icon="pi pi-plus" @click="openCreate" />
    </div>

    <div class="flex gap-3 mb-4">
      <InputText v-model="search" placeholder="Search by name..." class="w-72" @keyup.enter="load(0)" />
      <Select v-model="statusFilter" :options="statusOptions" option-label="label" option-value="value"
              placeholder="All statuses" class="w-44" @change="load(0)" />
      <Button icon="pi pi-refresh" text @click="load(0)" />
    </div>

    <div class="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <DataTable :value="items" :loading="loading" :rows="pageSize" :total-records="total"
                 lazy paginator row-hover class="cursor-pointer"
                 @page="onPage" @row-click="e => router.push(`/terminals/${e.data.id}`)">
        <Column field="name" header="Terminal Name" />
        <Column header="Provider">
          <template #body="{ data }">
            <button
              class="text-purple-600 hover:text-purple-800 hover:underline text-sm font-medium transition-colors"
              @click.stop="router.push(`/providers/${data.providerId}`)"
            >{{ data.providerName }}</button>
          </template>
        </Column>
        <Column field="description" header="Description" />
        <Column header="Status" style="width: 110px">
          <template #body="{ data }">
            <Tag :value="data.status" :severity="data.status === 'ACTIVE' ? 'success' : 'danger'" />
          </template>
        </Column>
        <Column header="" style="width:100px">
          <template #body="{ data }">
            <div class="flex items-center gap-1" @click.stop>
              <Button :icon="data.status === 'ACTIVE' ? 'pi pi-ban' : 'pi pi-check'"
                      :severity="data.status === 'ACTIVE' ? 'danger' : 'success'"
                      text rounded size="small" @click="toggleStatus(data)" />
              <i class="pi pi-angle-right text-slate-300 ml-1" />
            </div>
          </template>
        </Column>
        <template #empty><div class="text-center py-12 text-slate-400">No terminals found</div></template>
      </DataTable>
    </div>

    <!-- Create Dialog -->
    <Dialog v-model:visible="showCreate" header="Create Terminal" :modal="true" :style="{ width: '520px' }">
      <form class="space-y-4 pt-2" @submit.prevent="handleCreate">
        <div class="flex flex-col gap-1.5">
          <label class="text-sm font-medium text-slate-700">Provider ID *</label>
          <InputText v-model="form.providerId" placeholder="UUID of the provider" required />
        </div>
        <div class="flex flex-col gap-1.5">
          <label class="text-sm font-medium text-slate-700">Terminal Name *</label>
          <InputText v-model="form.name" required />
        </div>
        <div class="flex flex-col gap-1.5">
          <label class="text-sm font-medium text-slate-700">Description</label>
          <InputText v-model="form.description" />
        </div>
        <div class="flex flex-col gap-1.5">
          <label class="text-sm font-medium text-slate-700">Credentials (JSON) *</label>
          <Textarea v-model="form.credentialsRaw" rows="4" placeholder='{"apiKey": "...", "merchantId": "..."}' required />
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
import { useRouter } from 'vue-router'
import { useToast } from 'primevue/usetoast'
import { terminalApi } from '@/api/terminals'
import type { TerminalResponse } from '@/types'

const router = useRouter()
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Textarea from 'primevue/textarea'
import Select from 'primevue/select'
import Dialog from 'primevue/dialog'
import Tag from 'primevue/tag'

const toast = useToast()
const items = ref<TerminalResponse[]>([])
const total = ref(0)
const loading = ref(false)
const saving  = ref(false)
const showCreate = ref(false)
const page = ref(0)
const pageSize = ref(20)
const search = ref('')
const statusFilter = ref<string|null>(null)
const statusOptions = [{ label: 'Active', value: 'ACTIVE' }, { label: 'Disabled', value: 'DISABLED' }]

const form = reactive({ providerId: '', name: '', description: '', credentialsRaw: '' })

async function load(p = page.value) {
  page.value = p
  loading.value = true
  try {
    const { data } = await terminalApi.list({ page: p, size: pageSize.value, search: search.value || undefined, status: statusFilter.value || undefined })
    items.value = data.data.content
    total.value = data.data.totalElements
  } finally { loading.value = false }
}

function onPage(e: any) { pageSize.value = e.rows; load(e.page) }

function openCreate() {
  Object.assign(form, { providerId: '', name: '', description: '', credentialsRaw: '{}' })
  showCreate.value = true
}

async function handleCreate() {
  saving.value = true
  try {
    const credentials = JSON.parse(form.credentialsRaw)
    await terminalApi.create({ providerId: form.providerId, name: form.name, description: form.description || undefined, credentials })
    showCreate.value = false
    toast.add({ severity: 'success', summary: 'Terminal created', life: 3000 })
    load(0)
  } catch (e: any) {
    toast.add({ severity: 'error', summary: e?.response?.data?.message ?? 'Error (check JSON)', life: 4000 })
  } finally { saving.value = false }
}

async function toggleStatus(t: TerminalResponse) {
  const next = t.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE'
  await terminalApi.updateStatus(t.id, next)
  t.status = next
}

onMounted(() => load())
</script>
