<template>
  <div v-if="loading" class="flex justify-center py-20"><ProgressSpinner /></div>

  <div v-else-if="!provider" class="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-400">
    <i class="pi pi-server text-4xl mb-3 block text-slate-300" />
    <p class="font-medium">Provider not found</p>
    <Button class="mt-4" label="Back" icon="pi pi-arrow-left" text @click="goBack" />
  </div>

  <div v-else>
    <!-- ── Header ────────────────────────────────────────────────────────── -->
    <div class="flex items-center gap-4 mb-6">
      <Button icon="pi pi-arrow-left" text rounded @click="goBack" />
      <div class="flex-1 min-w-0">
        <div class="flex items-center gap-3 flex-wrap">
          <div class="w-9 h-9 rounded-xl bg-purple-100 flex items-center justify-center flex-shrink-0">
            <i class="pi pi-server text-purple-600 text-base" />
          </div>
          <h1 class="text-2xl font-bold text-slate-800">{{ provider.name }}</h1>
          <Tag :value="provider.status" :severity="provider.status === 'ACTIVE' ? 'success' : provider.status === 'INACTIVE' ? 'warn' : 'danger'" />
          <span v-if="provider.providerBrand" class="text-sm text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full">
            {{ provider.providerBrand }}
          </span>
        </div>
        <p class="text-slate-500 text-sm mt-0.5 ml-12">{{ provider.providerType }} · {{ provider.registryName }}</p>
      </div>
      <div class="flex gap-2">
        <Button label="Edit" icon="pi pi-pencil" severity="secondary" size="small" outlined @click="openEdit" />
        <Button :label="provider.status === 'ACTIVE' ? 'Deactivate' : 'Activate'"
                :severity="provider.status === 'ACTIVE' ? 'danger' : 'success'"
                size="small" outlined @click="cycleStatus" />
      </div>
    </div>

    <!-- ── Info cards ─────────────────────────────────────────────────────── -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
      <InfoCard label="Provider Type"     :value="provider.providerType" />
      <InfoCard label="Provider Brand"    :value="provider.providerBrand ?? '—'" />
      <InfoCard label="Registry Name"     :value="provider.registryName" />
      <InfoCard label="Country"           :value="provider.country ?? '—'" />
      <InfoCard label="Base Currency"     :value="provider.baseCurrency ?? '—'" />
      <InfoCard label="Business Email"    :value="provider.businessEmail ?? '—'" />
    </div>

    <!-- ── PSP Terminals section ─────────────────────────────────────────── -->
    <div class="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <div class="flex items-center justify-between px-5 py-4 border-b border-slate-100">
        <div class="flex items-center gap-2">
          <i class="pi pi-tablet text-slate-500" />
          <span class="font-semibold text-slate-700">PSP Terminals</span>
          <span class="text-xs bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full font-medium">
            {{ terminals.length }}
          </span>
        </div>
        <Button label="Add Terminal" icon="pi pi-plus" size="small" @click="openCreateTerminal" />
      </div>

      <DataTable :value="terminals" :loading="terminalsLoading">
        <Column field="name" header="Terminal Name" />
        <Column header="State" style="width:110px">
          <template #body="{ data }">
            <Tag :value="data.status" :severity="data.status === 'ACTIVE' ? 'success' : 'danger'" />
          </template>
        </Column>
        <Column field="description" header="Description">
          <template #body="{ data }">
            <span class="text-sm text-slate-500">{{ data.description || '—' }}</span>
          </template>
        </Column>
        <Column header="Actions" style="width:100px">
          <template #body="{ data }">
            <div class="flex gap-1">
              <Button
                :icon="data.status === 'ACTIVE' ? 'pi pi-ban' : 'pi pi-check'"
                :severity="data.status === 'ACTIVE' ? 'danger' : 'success'"
                text rounded size="small"
                :v-tooltip="data.status === 'ACTIVE' ? 'Disable' : 'Enable'"
                @click="toggleTerminal(data)"
              />
            </div>
          </template>
        </Column>
        <template #empty>
          <div class="text-center py-10 text-slate-400">
            <i class="pi pi-tablet text-3xl text-slate-200 block mb-2" />
            <p class="text-sm">No PSP terminals yet</p>
            <Button class="mt-3" label="Create first terminal" size="small" text @click="openCreateTerminal" />
          </div>
        </template>
      </DataTable>
    </div>

    <!-- ── Create Terminal Dialog ─────────────────────────────────────────── -->
    <Dialog v-model:visible="showCreateTerminal" header="Add PSP Terminal" :modal="true" :style="{ width: '480px' }">
      <form class="pt-2 flex flex-col gap-4" @submit.prevent="handleCreateTerminal">
        <div class="flex flex-col gap-1.5">
          <label class="text-sm font-medium text-slate-700">Terminal Name *</label>
          <InputText v-model="termForm.name" required />
        </div>
        <div class="flex flex-col gap-1.5">
          <label class="text-sm font-medium text-slate-700">Description</label>
          <InputText v-model="termForm.description" placeholder="Optional description" />
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <Button label="Cancel" severity="secondary" text @click="showCreateTerminal = false" />
          <Button label="Add Terminal" type="submit" :loading="termSaving" />
        </div>
      </form>
    </Dialog>

    <!-- ── Edit Provider Dialog ────────────────────────────────────────────── -->
    <Dialog v-model:visible="showEdit" header="Edit Provider" :modal="true" :style="{ width: '560px' }">
      <form class="pt-2" @submit.prevent="handleEdit">
        <div class="grid grid-cols-2 gap-4">
          <div class="col-span-2 flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Company Name *</label>
            <InputText v-model="editForm.name" required />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Provider Brand</label>
            <InputText v-model="editForm.providerBrand" />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Country</label>
            <InputText v-model="editForm.country" maxlength="2" placeholder="US" />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Base Currency</label>
            <InputText v-model="editForm.baseCurrency" maxlength="3" />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Business Email</label>
            <InputText v-model="editForm.businessEmail" type="email" />
          </div>
        </div>
        <div class="flex justify-end gap-2 pt-4">
          <Button label="Cancel" severity="secondary" text @click="showEdit = false" />
          <Button label="Save Changes" type="submit" :loading="editSaving" />
        </div>
      </form>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, defineComponent } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast }           from 'primevue/usetoast'
import { providerApi }        from '@/api/providers'
import { terminalApi }        from '@/api/terminals'
import { businessEntityApi }  from '@/api/businessEntities'
import type { ProviderResponse, TerminalResponse } from '@/types'
import ProgressSpinner from 'primevue/progressspinner'
import DataTable from 'primevue/datatable'
import Column    from 'primevue/column'
import Button    from 'primevue/button'
import InputText from 'primevue/inputtext'
import Dialog    from 'primevue/dialog'
import Tag       from 'primevue/tag'

const route  = useRoute()
const router = useRouter()
const toast  = useToast()
const id     = route.params.id as string

const provider         = ref<ProviderResponse | null>(null)
const terminals        = ref<TerminalResponse[]>([])
const loading          = ref(true)
const terminalsLoading = ref(false)

const showCreateTerminal = ref(false)
const termSaving         = ref(false)
const termForm           = reactive({ name: '', description: '' })

const showEdit   = ref(false)
const editSaving = ref(false)
const editForm   = reactive({ name: '', providerBrand: '', country: '', baseCurrency: '', businessEmail: '' })

async function loadProvider() {
  loading.value = true
  try {
    const { data } = await providerApi.getById(id)
    provider.value = data.data
  } catch {
    provider.value = null
  } finally {
    loading.value = false
  }
}

async function loadTerminals() {
  terminalsLoading.value = true
  try {
    const { data } = await terminalApi.list({ providerId: id, size: 100 })
    terminals.value = data.data.content
  } finally {
    terminalsLoading.value = false
  }
}

onMounted(() => { loadProvider(); loadTerminals() })

function goBack() { router.push('/business-entities') }

function openCreateTerminal() {
  Object.assign(termForm, { name: '', description: '' })
  showCreateTerminal.value = true
}

async function handleCreateTerminal() {
  termSaving.value = true
  try {
    await terminalApi.create({ providerId: id, name: termForm.name, description: termForm.description || undefined, credentials: {} })
    showCreateTerminal.value = false
    toast.add({ severity: 'success', summary: 'Terminal Added', life: 3000 })
    loadTerminals()
  } catch (e: any) {
    toast.add({ severity: 'error', summary: e?.response?.data?.message ?? 'Error', life: 4000 })
  } finally { termSaving.value = false }
}

async function toggleTerminal(term: TerminalResponse) {
  const next = term.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE'
  try {
    await terminalApi.updateStatus(term.id, next)
    term.status = next as any
  } catch { /* ignore */ }
}

function openEdit() {
  if (!provider.value) return
  Object.assign(editForm, {
    name: provider.value.name, providerBrand: provider.value.providerBrand ?? '',
    country: provider.value.country ?? '', baseCurrency: provider.value.baseCurrency ?? '',
    businessEmail: provider.value.businessEmail ?? ''
  })
  showEdit.value = true
}

async function handleEdit() {
  editSaving.value = true
  try {
    await businessEntityApi.update(provider.value!.businessEntityId, {
      name: editForm.name, providerBrand: editForm.providerBrand || undefined,
      country: editForm.country || undefined, baseCurrency: editForm.baseCurrency || undefined,
      businessEmail: editForm.businessEmail || undefined
    })
    showEdit.value = false
    toast.add({ severity: 'success', summary: 'Saved', life: 2000 })
    loadProvider()
  } catch (e: any) {
    toast.add({ severity: 'error', summary: e?.response?.data?.message ?? 'Error', life: 4000 })
  } finally { editSaving.value = false }
}

async function cycleStatus() {
  if (!provider.value) return
  const next = provider.value.status === 'ACTIVE' ? 'INACTIVE' : provider.value.status === 'INACTIVE' ? 'DISABLED' : 'ACTIVE'
  try {
    await businessEntityApi.updateStatus(provider.value.businessEntityId, next)
    provider.value.status = next as any
  } catch { /* ignore */ }
}

const InfoCard = defineComponent({
  props: ['label', 'value'],
  template: `<div class="bg-white rounded-xl border border-slate-200 px-4 py-3">
    <p class="text-xs text-slate-400 mb-0.5">{{ label }}</p>
    <p class="text-sm font-semibold text-slate-700">{{ value }}</p>
  </div>`
})
</script>
