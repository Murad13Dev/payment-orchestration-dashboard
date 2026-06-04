<template>
  <div v-if="loading" class="flex justify-center py-20"><ProgressSpinner /></div>

  <div v-else-if="!merchant" class="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-400">
    <i class="pi pi-building text-4xl mb-3 block text-slate-300" />
    <p class="font-medium">Merchant not found</p>
    <Button class="mt-4" label="Back" icon="pi pi-arrow-left" text @click="goBack" />
  </div>

  <div v-else>
    <!-- ── Header ────────────────────────────────────────────────────────── -->
    <div class="flex items-center gap-4 mb-6">
      <Button icon="pi pi-arrow-left" text rounded @click="goBack" />
      <div class="flex-1 min-w-0">
        <div class="flex items-center gap-3 flex-wrap">
          <div class="w-9 h-9 rounded-xl bg-blue-100 flex items-center justify-center flex-shrink-0">
            <i class="pi pi-building text-blue-600 text-base" />
          </div>
          <h1 class="text-2xl font-bold text-slate-800">{{ merchant.name }}</h1>
          <Tag :value="merchant.status" :severity="merchant.status === 'ACTIVE' ? 'success' : merchant.status === 'INACTIVE' ? 'warn' : 'danger'" />
        </div>
        <p class="text-slate-500 text-sm mt-0.5 ml-12">{{ merchant.registryName }}</p>
      </div>
      <div class="flex gap-2">
        <Button label="Edit" icon="pi pi-pencil" severity="secondary" size="small" outlined @click="openEdit" />
        <Button :label="merchant.status === 'ACTIVE' ? 'Deactivate' : 'Activate'"
                :severity="merchant.status === 'ACTIVE' ? 'danger' : 'success'"
                size="small" outlined @click="cycleStatus" />
      </div>
    </div>

    <!-- ── Info cards ─────────────────────────────────────────────────────── -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
      <InfoCard label="Registry Name"       :value="merchant.registryName" />
      <InfoCard label="Registration Flow"   :value="merchant.registrationFlow ?? '—'" />
      <InfoCard label="Country"             :value="merchant.country ?? '—'" />
      <InfoCard label="Base Currency"       :value="merchant.baseCurrency ?? '—'" />
      <InfoCard label="Business Email"      :value="merchant.businessEmail ?? '—'" />
      <InfoCard label="MCC"                 :value="merchant.mcc ?? '—'" />
    </div>

    <!-- ── Shops section ─────────────────────────────────────────────────── -->
    <div class="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <div class="flex items-center justify-between px-5 py-4 border-b border-slate-100">
        <div class="flex items-center gap-2">
          <i class="pi pi-shopping-bag text-slate-500" />
          <span class="font-semibold text-slate-700">Shops</span>
          <span class="text-xs bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full font-medium">
            {{ shops.length }}
          </span>
        </div>
        <Button label="Add Shop" icon="pi pi-plus" size="small" @click="openCreateShop" />
      </div>

      <DataTable :value="shops" :loading="shopsLoading" row-hover class="cursor-pointer" @row-click="goToShop">
        <Column field="name" header="Shop Name" />
        <Column field="displayName" header="Display Name">
          <template #body="{ data }">
            <span class="text-slate-500 text-sm">{{ data.displayName || '—' }}</span>
          </template>
        </Column>
        <Column field="url" header="URL">
          <template #body="{ data }">
            <span class="text-xs text-slate-400 truncate block max-w-[180px]">{{ data.url || '—' }}</span>
          </template>
        </Column>
        <Column field="addressCountry" header="Country" style="width:90px" />
        <Column header="Status" style="width:110px">
          <template #body="{ data }">
            <Tag :value="data.status" :severity="data.status === 'ACTIVE' ? 'success' : 'warn'" />
          </template>
        </Column>
        <Column header="" style="width:50px">
          <template #body>
            <i class="pi pi-angle-right text-slate-300" />
          </template>
        </Column>
        <template #empty>
          <div class="text-center py-10 text-slate-400">
            <i class="pi pi-shopping-bag text-3xl text-slate-200 block mb-2" />
            <p class="text-sm">No shops yet</p>
            <Button class="mt-3" label="Create first shop" size="small" text @click="openCreateShop" />
          </div>
        </template>
      </DataTable>
    </div>

    <!-- ── Create Shop Dialog ─────────────────────────────────────────────── -->
    <Dialog v-model:visible="showCreateShop" header="Create Shop" :modal="true" :style="{ width: '560px' }">
      <form class="pt-2" @submit.prevent="handleCreateShop">
        <div class="grid grid-cols-2 gap-4">
          <div class="col-span-2 flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Shop Name *</label>
            <InputText v-model="shopForm.name" required />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Display Name</label>
            <InputText v-model="shopForm.displayName" />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Country (ISO 2)</label>
            <InputText v-model="shopForm.addressCountry" maxlength="2" placeholder="US" />
          </div>
          <div class="col-span-2 flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Shop URL</label>
            <InputText v-model="shopForm.url" placeholder="https://…" />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Return URL</label>
            <InputText v-model="shopForm.returnUrl" placeholder="https://…" />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Webhook URL</label>
            <InputText v-model="shopForm.webhookUrl" placeholder="https://…" />
          </div>
        </div>
        <div class="flex justify-end gap-2 pt-4">
          <Button label="Cancel" severity="secondary" text @click="showCreateShop = false" />
          <Button label="Create Shop" type="submit" :loading="shopSaving" />
        </div>
      </form>
    </Dialog>

    <!-- Edit Merchant Dialog (reuse business entity form) -->
    <Dialog v-model:visible="showEdit" header="Edit Merchant" :modal="true" :style="{ width: '560px' }">
      <form class="pt-2" @submit.prevent="handleEdit">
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
            <label class="text-sm font-medium text-slate-700">Country</label>
            <InputText v-model="editForm.country" maxlength="2" placeholder="US" />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Base Currency</label>
            <InputText v-model="editForm.baseCurrency" maxlength="3" placeholder="USD" />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">MCC</label>
            <InputText v-model="editForm.mcc" maxlength="4" placeholder="5411" />
          </div>
          <div class="col-span-2 flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Business Email</label>
            <InputText v-model="editForm.businessEmail" type="email" />
          </div>
          <div class="col-span-2 flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Website URL</label>
            <InputText v-model="editForm.websiteUrl" placeholder="https://…" />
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
import { ref, reactive, onMounted, defineComponent, h } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast }           from 'primevue/usetoast'
import { merchantApi }        from '@/api/merchants'
import { shopApi }            from '@/api/shops'
import { businessEntityApi }  from '@/api/businessEntities'
import type { MerchantResponse, ShopResponse } from '@/types'
import ProgressSpinner from 'primevue/progressspinner'
import DataTable  from 'primevue/datatable'
import Column     from 'primevue/column'
import Button     from 'primevue/button'
import InputText  from 'primevue/inputtext'
import Dialog     from 'primevue/dialog'
import Tag        from 'primevue/tag'

const route  = useRoute()
const router = useRouter()
const toast  = useToast()
const id     = route.params.id as string

const merchant     = ref<MerchantResponse | null>(null)
const shops        = ref<ShopResponse[]>([])
const loading      = ref(true)
const shopsLoading = ref(false)

// ── Edit merchant ─────────────────────────────────────────────────────────────
const showEdit  = ref(false)
const editSaving = ref(false)
const editForm  = reactive({ name: '', registryName: '', country: '', baseCurrency: '', mcc: '', businessEmail: '', websiteUrl: '' })

// ── Create shop ───────────────────────────────────────────────────────────────
const showCreateShop = ref(false)
const shopSaving     = ref(false)
const shopForm       = reactive({ name: '', displayName: '', addressCountry: '', url: '', returnUrl: '', webhookUrl: '' })

// ── Load ──────────────────────────────────────────────────────────────────────

async function loadMerchant() {
  loading.value = true
  try {
    const { data } = await merchantApi.getById(id)
    merchant.value = data.data
  } catch {
    merchant.value = null
  } finally {
    loading.value = false
  }
}

async function loadShops() {
  shopsLoading.value = true
  try {
    const { data } = await shopApi.list({ merchantId: id, size: 100 })
    shops.value = data.data.content
  } finally {
    shopsLoading.value = false
  }
}

onMounted(() => { loadMerchant(); loadShops() })

// ── Navigation ────────────────────────────────────────────────────────────────

function goBack()              { router.push('/business-entities') }
function goToShop(e: any)      { router.push(`/shops/${e.data.id}`) }
function openCreateShop()      { Object.assign(shopForm, { name: '', displayName: '', addressCountry: '', url: '', returnUrl: '', webhookUrl: '' }); showCreateShop.value = true }

// ── Create shop ───────────────────────────────────────────────────────────────

async function handleCreateShop() {
  shopSaving.value = true
  try {
    await shopApi.create({ ...shopForm, merchantId: id })
    showCreateShop.value = false
    toast.add({ severity: 'success', summary: 'Shop Created', life: 3000 })
    loadShops()
  } catch (e: any) {
    toast.add({ severity: 'error', summary: e?.response?.data?.message ?? 'Error', life: 4000 })
  } finally { shopSaving.value = false }
}

// ── Edit merchant ─────────────────────────────────────────────────────────────

function openEdit() {
  if (!merchant.value) return
  Object.assign(editForm, {
    name: merchant.value.name, registryName: merchant.value.registryName ?? '',
    country: merchant.value.country ?? '', baseCurrency: merchant.value.baseCurrency ?? '',
    mcc: merchant.value.mcc ?? '', businessEmail: merchant.value.businessEmail ?? '',
    websiteUrl: merchant.value.websiteUrl ?? ''
  })
  showEdit.value = true
}

async function handleEdit() {
  editSaving.value = true
  try {
    await businessEntityApi.update(merchant.value!.businessEntityId, {
      name: editForm.name, registryName: editForm.registryName || undefined,
      country: editForm.country || undefined, baseCurrency: editForm.baseCurrency || undefined,
      mcc: editForm.mcc || undefined, businessEmail: editForm.businessEmail || undefined,
      websiteUrl: editForm.websiteUrl || undefined
    })
    showEdit.value = false
    toast.add({ severity: 'success', summary: 'Saved', life: 2000 })
    loadMerchant()
  } catch (e: any) {
    toast.add({ severity: 'error', summary: e?.response?.data?.message ?? 'Error', life: 4000 })
  } finally { editSaving.value = false }
}

// ── Status ────────────────────────────────────────────────────────────────────

async function cycleStatus() {
  if (!merchant.value) return
  const next = merchant.value.status === 'ACTIVE' ? 'INACTIVE' : merchant.value.status === 'INACTIVE' ? 'DISABLED' : 'ACTIVE'
  try {
    await businessEntityApi.updateStatus(merchant.value.businessEntityId, next)
    merchant.value.status = next as any
  } catch { /* ignore */ }
}

// ── InfoCard inline component ─────────────────────────────────────────────────

const InfoCard = defineComponent({
  props: ['label', 'value'],
  template: `<div class="bg-white rounded-xl border border-slate-200 px-4 py-3">
    <p class="text-xs text-slate-400 mb-0.5">{{ label }}</p>
    <p class="text-sm font-semibold text-slate-700">{{ value }}</p>
  </div>`
})
</script>
