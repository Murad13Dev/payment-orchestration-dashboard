<template>
  <div>
    <!-- Header -->
    <div class="flex items-center justify-between mb-6">
      <div class="flex items-center gap-4">
        <!-- Type selector — the main switcher -->
        <Select
          v-model="typeFilter"
          :options="typeOptions"
          option-label="label"
          option-value="value"
          class="w-44 font-semibold"
          @change="load(0)"
        >
          <template #value="{ value }">
            <div class="flex items-center gap-2">
              <i :class="['pi text-sm', value === 'MERCHANT' ? 'pi-building text-blue-500' : 'pi-server text-purple-500']" />
              <span class="font-semibold">{{ typeOptions.find(o => o.value === value)?.label }}</span>
            </div>
          </template>
          <template #option="{ option }">
            <div class="flex items-center gap-2">
              <i :class="['pi text-sm', option.value === 'MERCHANT' ? 'pi-building text-blue-500' : 'pi-server text-purple-500']" />
              {{ option.label }}
            </div>
          </template>
        </Select>

        <div>
          <h1 class="text-2xl font-bold text-slate-800">
            {{ typeFilter === 'MERCHANT' ? 'Merchants' : 'PSP Providers' }}
          </h1>
          <p class="text-slate-500 text-sm">{{ total }} {{ typeFilter === 'MERCHANT' ? 'merchant' : 'provider' }}(s) total</p>
        </div>
      </div>

      <Button
        :label="typeFilter === 'MERCHANT' ? 'Add Merchant' : 'Add Provider'"
        icon="pi pi-plus"
        @click="openCreate"
      />
    </div>

    <!-- Search + status filter -->
    <div class="flex gap-3 mb-4">
      <InputText v-model="search" placeholder="Search by name…" class="w-72" @keyup.enter="load(0)" />
      <Select v-model="statusFilter" :options="statusOptions" option-label="label" option-value="value"
              placeholder="All statuses" class="w-44" @change="load(0)" show-clear />
      <Button icon="pi pi-refresh" text @click="load(0)" />
    </div>

    <!-- Table -->
    <div class="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <DataTable
        :value="items"
        :loading="loading"
        :rows="pageSize"
        :total-records="total"
        lazy paginator
        row-hover
        class="cursor-pointer"
        @page="onPage"
        @row-click="onRowClick"
      >
        <Column field="name" :header="typeFilter === 'MERCHANT' ? 'Merchant Name' : 'Provider Name'" />
        <Column field="registryName" header="Registry Name" />
        <Column field="registrationFlow" header="Reg. Flow" style="width:140px">
          <template #body="{ data }">
            <span class="text-xs text-slate-500">{{ data.registrationFlow || '—' }}</span>
          </template>
        </Column>
        <Column field="country" header="Country" style="width:80px" />
        <Column field="baseCurrency" header="Currency" style="width:80px" />

        <!-- Merchant-specific column -->
        <Column v-if="typeFilter === 'MERCHANT'" header="MCC" style="width:80px">
          <template #body="{ data }">
            <span class="text-xs text-slate-500">{{ data.mcc || '—' }}</span>
          </template>
        </Column>

        <!-- Provider-specific columns -->
        <Column v-if="typeFilter === 'PROVIDER'" header="Type" style="width:110px">
          <template #body="{ data }">
            <Tag :value="data.providerType" severity="secondary" />
          </template>
        </Column>
        <Column v-if="typeFilter === 'PROVIDER'" header="Brand" style="width:120px">
          <template #body="{ data }">
            <span class="text-sm font-medium text-slate-700">{{ data.providerBrand || '—' }}</span>
          </template>
        </Column>

        <Column header="Status" style="width:110px">
          <template #body="{ data }">
            <Tag :value="data.status" :severity="statusSeverity(data.status)" />
          </template>
        </Column>

        <!-- Actions — edit + status toggle only (row click goes to detail) -->
        <Column header="" style="width:90px">
          <template #body="{ data }">
            <div class="flex gap-1" @click.stop>
              <Button icon="pi pi-pencil" text rounded size="small"
                      v-tooltip="'Edit'" @click="openEdit(data)" />
              <Button
                :icon="data.status !== 'DISABLED' ? 'pi pi-ban' : 'pi pi-check'"
                :severity="data.status !== 'DISABLED' ? 'danger' : 'success'"
                text rounded size="small"
                v-tooltip="data.status !== 'DISABLED' ? 'Disable' : 'Enable'"
                @click="cycleStatus(data)"
              />
            </div>
          </template>
        </Column>

        <template #empty>
          <div class="text-center py-12 text-slate-400">
            No {{ typeFilter === 'MERCHANT' ? 'merchants' : 'providers' }} found
          </div>
        </template>
      </DataTable>
    </div>

    <!-- Hint: click row for detail -->
    <p class="text-xs text-slate-400 mt-2 text-right">
      <i class="pi pi-info-circle mr-1" />
      Click a row to view details
    </p>

    <!-- Create / Edit Dialog -->
    <Dialog
      v-model:visible="showForm"
      :header="editItem ? `Edit ${editItem.entityType === 'MERCHANT' ? 'Merchant' : 'Provider'}` : (typeFilter === 'MERCHANT' ? 'Add Merchant' : 'Add Provider')"
      :modal="true" :style="{ width: '640px' }"
    >
      <form class="pt-2" @submit.prevent="handleSubmit">

        <!-- Entity Type — shown only on create, pre-set from typeFilter -->
        <div v-if="!editItem" class="mb-5">
          <label class="text-sm font-medium text-slate-700 block mb-2">Type *</label>
          <div class="flex gap-3">
            <button
              v-for="t in ['MERCHANT', 'PROVIDER']"
              :key="t"
              type="button"
              class="flex-1 py-3 rounded-xl border-2 text-sm font-semibold transition-all"
              :class="form.entityType === t
                ? (t === 'MERCHANT' ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-purple-600 bg-purple-50 text-purple-700')
                : 'border-slate-200 text-slate-400 hover:border-slate-300'"
              @click="form.entityType = t as any"
            >
              <i :class="['pi mr-2', t === 'MERCHANT' ? 'pi-building' : 'pi-server']" />
              {{ t === 'MERCHANT' ? 'Merchant' : 'PSP Provider' }}
            </button>
          </div>
        </div>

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
            <label class="text-sm font-medium text-slate-700">Country (ISO 2)</label>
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

          <template v-if="form.entityType === 'MERCHANT'">
            <div class="col-span-2 border-t border-slate-100 pt-3">
              <p class="text-xs font-semibold text-blue-600 uppercase tracking-wide mb-3">Merchant Settings</p>
            </div>
            <div class="flex flex-col gap-1.5">
              <label class="text-sm font-medium text-slate-700">Website URL</label>
              <InputText v-model="form.websiteUrl" placeholder="https://…" />
            </div>
            <div class="flex flex-col gap-1.5">
              <label class="text-sm font-medium text-slate-700">MCC (4 digits)</label>
              <InputText v-model="form.mcc" maxlength="4" placeholder="5411" />
            </div>
          </template>

          <template v-if="form.entityType === 'PROVIDER'">
            <div class="col-span-2 border-t border-slate-100 pt-3">
              <p class="text-xs font-semibold text-purple-600 uppercase tracking-wide mb-3">Provider Settings</p>
            </div>
            <div class="flex flex-col gap-1.5">
              <label class="text-sm font-medium text-slate-700">Provider Type *</label>
              <Select v-model="form.providerType" :options="providerTypeOptions"
                      option-label="label" option-value="value" :required="form.entityType === 'PROVIDER'" />
            </div>
            <div class="flex flex-col gap-1.5">
              <label class="text-sm font-medium text-slate-700">Provider Brand</label>
              <InputText v-model="form.providerBrand" placeholder="e.g. Stripe, Adyen" />
            </div>
          </template>
        </div>

        <div class="flex justify-end gap-2 pt-4">
          <Button label="Cancel" severity="secondary" text @click="showForm = false" />
          <Button :label="editItem ? 'Save Changes' : 'Create'" type="submit" :loading="saving" />
        </div>
      </form>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useToast }  from 'primevue/usetoast'
import { businessEntityApi } from '@/api/businessEntities'
import type { BusinessEntityResponse, EntityType } from '@/types'
import DataTable from 'primevue/datatable'
import Column   from 'primevue/column'
import Button   from 'primevue/button'
import InputText from 'primevue/inputtext'
import Select   from 'primevue/select'
import Dialog   from 'primevue/dialog'
import Tag      from 'primevue/tag'

const router = useRouter()
const toast  = useToast()

const items    = ref<BusinessEntityResponse[]>([])
const total    = ref(0)
const loading  = ref(false)
const saving   = ref(false)
const showForm = ref(false)
const editItem = ref<BusinessEntityResponse | null>(null)
const page     = ref(0)
const pageSize = ref(20)
const search       = ref('')
const typeFilter   = ref<EntityType>('MERCHANT')   // default: Merchant
const statusFilter = ref<string | null>(null)

// ── Options ───────────────────────────────────────────────────────────────────

const typeOptions = [
  { label: 'Merchants', value: 'MERCHANT' },
  { label: 'PSP Providers', value: 'PROVIDER' }
]
const statusOptions = [
  { label: 'Active',   value: 'ACTIVE'   },
  { label: 'Inactive', value: 'INACTIVE' },
  { label: 'Disabled', value: 'DISABLED' }
]
const regFlowOptions = [
  { label: 'Individual',      value: 'INDIVIDUAL'      },
  { label: 'Corporate',       value: 'CORPORATE'       },
  { label: 'Sole Proprietor', value: 'SOLE_PROPRIETOR' },
  { label: 'Partnership',     value: 'PARTNERSHIP'     }
]
const providerTypeOptions = [
  { label: 'Bank',       value: 'BANK'       },
  { label: 'PSP',        value: 'PSP'        },
  { label: 'Aggregator', value: 'AGGREGATOR' },
  { label: 'Wallet',     value: 'WALLET'     }
]

// ── Form ──────────────────────────────────────────────────────────────────────

const emptyForm = () => ({
  entityType: typeFilter.value as EntityType,
  name: '', registrationFlow: '' as any, registryName: '',
  registrationDate: '', country: '', registeredAddress: '',
  businessEmail: '', baseCurrency: 'USD',
  websiteUrl: '', mcc: '',
  providerType: '' as any, providerBrand: ''
})
const form = reactive(emptyForm())

// ── Load ──────────────────────────────────────────────────────────────────────

async function load(p = page.value) {
  page.value = p; loading.value = true
  try {
    const { data } = await businessEntityApi.list({
      page: p, size: pageSize.value,
      entityType: typeFilter.value,
      status:     statusFilter.value || undefined,
      search:     search.value       || undefined
    })
    items.value = data.data.content
    total.value = data.data.totalElements
  } finally { loading.value = false }
}

function onPage(e: any) { pageSize.value = e.rows; load(e.page) }

// ── Row click → detail page ───────────────────────────────────────────────────

function onRowClick(e: any) {
  const item = e.data as BusinessEntityResponse
  if (item.entityType === 'MERCHANT' && item.merchantId) {
    router.push(`/merchants/${item.merchantId}`)
  } else if (item.entityType === 'PROVIDER' && item.providerId) {
    router.push(`/providers/${item.providerId}`)
  }
}

// ── Create / Edit ─────────────────────────────────────────────────────────────

function openCreate() {
  editItem.value = null
  Object.assign(form, { ...emptyForm(), entityType: typeFilter.value })
  showForm.value = true
}

function openEdit(item: BusinessEntityResponse) {
  editItem.value = item
  Object.assign(form, {
    entityType: item.entityType,
    name: item.name, registrationFlow: item.registrationFlow || '',
    registryName: item.registryName || '', registrationDate: item.registrationDate || '',
    country: item.country || '', registeredAddress: item.registeredAddress || '',
    businessEmail: item.businessEmail || '', baseCurrency: item.baseCurrency || 'USD',
    websiteUrl: item.websiteUrl || '', mcc: item.mcc || '',
    providerType: item.providerType || '', providerBrand: item.providerBrand || ''
  })
  showForm.value = true
}

async function handleSubmit() {
  saving.value = true
  try {
    if (editItem.value) {
      await businessEntityApi.update(editItem.value.id, {
        name: form.name, registrationFlow: form.registrationFlow || undefined,
        registryName: form.registryName || undefined, registrationDate: form.registrationDate || undefined,
        country: form.country || undefined, registeredAddress: form.registeredAddress || undefined,
        businessEmail: form.businessEmail || undefined, baseCurrency: form.baseCurrency || undefined,
        websiteUrl: form.websiteUrl || undefined, mcc: form.mcc || undefined,
        providerType: form.providerType || undefined, providerBrand: form.providerBrand || undefined
      })
      toast.add({ severity: 'success', summary: 'Updated', life: 2000 })
    } else {
      await businessEntityApi.create({
        entityType: form.entityType, name: form.name,
        registrationFlow: form.registrationFlow, registryName: form.registryName,
        registrationDate: form.registrationDate || undefined, country: form.country || undefined,
        registeredAddress: form.registeredAddress || undefined, businessEmail: form.businessEmail || undefined,
        baseCurrency: form.baseCurrency || undefined, websiteUrl: form.websiteUrl || undefined,
        mcc: form.mcc || undefined, providerType: form.providerType || undefined,
        providerBrand: form.providerBrand || undefined
      })
      toast.add({ severity: 'success', summary: `${form.entityType === 'MERCHANT' ? 'Merchant' : 'Provider'} created`, life: 3000 })
    }
    showForm.value = false
    load(0)
  } catch (e: any) {
    toast.add({ severity: 'error', summary: e?.response?.data?.message ?? 'Error', life: 4000 })
  } finally { saving.value = false }
}

async function cycleStatus(item: BusinessEntityResponse) {
  const next = item.status === 'ACTIVE' ? 'INACTIVE' : item.status === 'INACTIVE' ? 'DISABLED' : 'ACTIVE'
  try {
    await businessEntityApi.updateStatus(item.id, next)
    item.status = next as any
  } catch { /* ignore */ }
}

function statusSeverity(s: string) {
  return s === 'ACTIVE' ? 'success' : s === 'INACTIVE' ? 'warn' : 'danger'
}

onMounted(() => load())
</script>
