<template>
  <div class="flex flex-col h-full">
    <!-- ── Header ─────────────────────────────────────────────────────────── -->
    <div class="flex items-center justify-between mb-4">
      <div>
        <h1 class="text-2xl font-bold text-slate-800">Shops</h1>
        <p class="text-slate-500 text-sm mt-0.5">Manage and configure shop payment systems</p>
      </div>
      <Button label="New Shop" icon="pi pi-plus" size="small" @click="openCreate" />
    </div>

    <!-- ── Filters ────────────────────────────────────────────────────────── -->
    <div class="flex gap-2 mb-4 flex-wrap items-center">
      <IconField class="flex-1 min-w-[180px] max-w-xs">
        <InputIcon class="pi pi-search" />
        <InputText v-model="search" placeholder="Search by shop name…"
                   class="w-full" @keyup.enter="load(0)" />
      </IconField>
      <Select v-model="statusFilter"
              :options="[{label:'Active',value:'ACTIVE'},{label:'Inactive',value:'INACTIVE'}]"
              option-label="label" option-value="value"
              placeholder="All statuses" show-clear class="w-44" @change="load(0)" />
      <Button icon="pi pi-search" label="Search" @click="load(0)" />
      <Button v-if="search || statusFilter" icon="pi pi-times" severity="secondary" text @click="search=''; statusFilter=''; load(0)" />
    </div>

    <!-- ── Split panel ────────────────────────────────────────────────────── -->
    <div class="flex gap-4 flex-1 min-h-0">

      <!-- Left: list -->
      <div :class="['transition-all duration-300 overflow-auto', selected ? 'w-[50%]' : 'w-full']">
        <div class="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <DataTable :value="items" :loading="loading" :rows="pageSize" :total-records="total"
                     lazy paginator row-hover class="cursor-pointer"
                     :row-class="r => r.id === selected?.id ? 'bg-blue-50' : ''"
                     @page="e => load(e.page)" @row-click="e => selectRow(e.data)">

            <Column header="Shop" style="min-width:140px">
              <template #body="{ data }">
                <div>
                  <p class="font-semibold text-sm text-slate-800">{{ data.displayName || data.name }}</p>
                  <p v-if="data.displayName" class="text-xs text-slate-400">{{ data.name }}</p>
                </div>
              </template>
            </Column>

            <Column header="Merchant">
              <template #body="{ data }">
                <button class="text-blue-600 hover:text-blue-800 hover:underline text-sm font-medium transition-colors"
                        @click.stop="router.push(`/merchants/${data.merchantId}`)">
                  {{ data.merchantName }}
                </button>
              </template>
            </Column>

            <Column header="Country" style="width:150px">
              <template #body="{ data }">
                <div v-if="data.addressCountry" class="flex items-center gap-1.5">
                  <span class="text-base leading-none">{{ countryFlag(data.addressCountry) }}</span>
                  <span class="text-xs text-slate-600 font-medium">{{ countryName(data.addressCountry) }}</span>
                </div>
                <span v-else class="text-slate-300 text-sm">—</span>
              </template>
            </Column>

            <Column header="Status" style="width:110px">
              <template #body="{ data }">
                <Tag :value="data.status" :severity="data.status === 'ACTIVE' ? 'success' : 'warn'" />
              </template>
            </Column>

            <Column header="" style="width:80px">
              <template #body="{ data }">
                <div class="flex items-center gap-1" @click.stop>
                  <Button :icon="data.status === 'ACTIVE' ? 'pi pi-ban' : 'pi pi-check'"
                          :severity="data.status === 'ACTIVE' ? 'danger' : 'success'"
                          text rounded size="small" @click="toggleStatus(data)" />
                  <i class="pi pi-angle-right text-slate-300" />
                </div>
              </template>
            </Column>

            <template #empty>
              <div class="text-center py-12 text-slate-400">No shops found</div>
            </template>
          </DataTable>
        </div>
      </div>

      <!-- Right: detail panel -->
      <Transition name="slide-right">
        <div v-if="selected" class="w-[50%] flex-shrink-0 overflow-auto">
          <div class="bg-white rounded-xl border border-slate-200 h-full">

            <!-- Panel header -->
            <div class="flex items-start justify-between p-4 border-b border-slate-100 sticky top-0 bg-white z-10">
              <div class="flex items-start gap-3 min-w-0">
                <div class="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center flex-shrink-0">
                  <i class="pi pi-shopping-bag text-emerald-600 text-base" />
                </div>
                <div class="min-w-0">
                  <div class="flex items-center gap-2 flex-wrap">
                    <h3 class="font-bold text-slate-800 text-base">{{ selected.displayName || selected.name }}</h3>
                    <Tag :value="selected.status" :severity="selected.status === 'ACTIVE' ? 'success' : 'warn'" />
                  </div>
                  <button class="text-xs text-blue-500 hover:text-blue-700 hover:underline mt-0.5 transition-colors"
                          @click="router.push(`/merchants/${selected.merchantId}`)">
                    {{ selected.merchantName }}
                  </button>
                </div>
              </div>
              <div class="flex gap-1 flex-shrink-0 ml-2">
                <Button icon="pi pi-arrow-up-right" text rounded size="small" v-tooltip="'Full detail'"
                        @click="router.push(`/shops/${selected.id}`)" />
                <Button icon="pi pi-times" text rounded size="small" @click="selected = null" />
              </div>
            </div>

            <div class="p-4 space-y-4">

              <!-- General info -->
              <div>
                <p class="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">General Information</p>
                <div class="space-y-0 bg-slate-50/50 rounded-xl px-3 py-1">
                  <InfoRow label="Name"         :value="selected.name" />
                  <InfoRow label="Display Name" :value="selected.displayName ?? '—'" />
                  <InfoRow label="Country"      :value="selected.addressCountry ?? '—'" />
                  <InfoRow label="URL"          :value="selected.url ?? '—'" />
                  <InfoRow label="Return URL"   :value="selected.returnUrl ?? '—'" />
                  <InfoRow label="Webhook URL"  :value="selected.webhookUrl ?? '—'" />
                </div>
              </div>

              <!-- Signing key -->
              <div>
                <p class="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Signing Key</p>
                <div class="bg-slate-50 rounded-xl p-3 flex items-center gap-2">
                  <code class="flex-1 text-xs font-mono text-slate-600 truncate">{{ selected.signingKeyMasked }}</code>
                </div>
              </div>

              <!-- Quick actions -->
              <div class="grid grid-cols-2 gap-2">
                <Button label="Full Settings" icon="pi pi-cog" size="small" outlined class="w-full"
                        @click="router.push(`/shops/${selected.id}`)" />
                <Button label="Add Connector" icon="pi pi-plus" size="small" severity="secondary" class="w-full"
                        @click="router.push(`/shops/${selected.id}?tab=3`)" />
              </div>

            </div>
          </div>
        </div>
      </Transition>
    </div>

    <!-- Create Dialog -->
    <Dialog v-model:visible="showCreate" header="Create Shop" :modal="true" :style="{ width: '560px' }">
      <form class="pt-2" @submit.prevent="handleCreate">
        <div class="grid grid-cols-2 gap-4">
          <div class="col-span-2 flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Merchant *</label>
            <Select v-model="form.merchantId" :options="merchants" option-label="name" option-value="merchantId"
                    placeholder="Select merchant" required />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Shop Name *</label>
            <InputText v-model="form.name" required />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Display Name</label>
            <InputText v-model="form.displayName" />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Country (ISO 2)</label>
            <InputText v-model="form.addressCountry" maxlength="2" placeholder="US" />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Shop URL</label>
            <InputText v-model="form.url" placeholder="https://…" />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Return URL</label>
            <InputText v-model="form.returnUrl" placeholder="https://…" />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Webhook URL</label>
            <InputText v-model="form.webhookUrl" placeholder="https://…" />
          </div>
        </div>
        <div class="flex justify-end gap-2 pt-4">
          <Button label="Cancel" severity="secondary" text @click="showCreate = false" />
          <Button label="Create Shop" type="submit" :loading="saving" />
        </div>
      </form>
    </Dialog>

    <!-- One-time key dialog -->
    <Dialog v-model:visible="showKey" header="⚠️ Signing Key — Save Now" :modal="true" :style="{ width: '500px' }">
      <div class="pt-2 space-y-3">
        <p class="text-sm text-amber-700 bg-amber-50 p-3 rounded-xl">This key will NOT be shown again. Copy it now.</p>
        <div class="bg-slate-900 rounded-xl p-4 font-mono text-sm text-emerald-400 break-all select-all">{{ newKey }}</div>
        <div class="flex justify-end"><Button label="I saved the key" @click="showKey = false" /></div>
      </div>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, defineComponent, h } from 'vue'
import { useRouter } from 'vue-router'
import { useToast }  from 'primevue/usetoast'
import { shopApi }       from '@/api/shops'
import { merchantApi }   from '@/api/merchants'
import { connectorApi }  from '@/api/connectors'
import type { ShopResponse } from '@/types'
import DataTable    from 'primevue/datatable'
import Column       from 'primevue/column'
import Button       from 'primevue/button'
import InputText    from 'primevue/inputtext'
import IconField    from 'primevue/iconfield'
import InputIcon    from 'primevue/inputicon'
import Select       from 'primevue/select'
import { countryFlag, countryName } from '@/composables/useBrand'
import Dialog    from 'primevue/dialog'
import Tag       from 'primevue/tag'

const router = useRouter()
const toast  = useToast()

const items      = ref<ShopResponse[]>([])
const merchants  = ref<any[]>([])
const total      = ref(0)
const loading    = ref(false)
const saving     = ref(false)
const showCreate = ref(false)
const showKey    = ref(false)
const newKey     = ref('')
const selected   = ref<ShopResponse | null>(null)
const page       = ref(0)
const pageSize   = ref(20)
const search     = ref('')
const statusFilter = ref('')

const form = reactive({ merchantId: '', name: '', displayName: '', url: '', addressCountry: '', returnUrl: '', webhookUrl: '' })

async function load(p = page.value) {
  page.value = p; loading.value = true
  try {
    const params: any = { page: p, size: pageSize.value }
    if (search.value)       params.search = search.value
    if (statusFilter.value) params.status = statusFilter.value
    const { data } = await shopApi.list(params)
    items.value = data.data.content
    total.value = data.data.totalElements
  } finally { loading.value = false }
}

function selectRow(item: ShopResponse) {
  selected.value = selected.value?.id === item.id ? null : item
}

async function openCreate() {
  if (!merchants.value.length) {
    const { data } = await merchantApi.list({ size: 100 })
    merchants.value = data.data.content
  }
  Object.assign(form, { merchantId: '', name: '', displayName: '', url: '', addressCountry: '', returnUrl: '', webhookUrl: '' })
  showCreate.value = true
}

async function handleCreate() {
  saving.value = true
  try {
    const { data } = await shopApi.create({
      merchantId: form.merchantId, name: form.name, displayName: form.displayName || undefined,
      url: form.url || undefined, addressCountry: form.addressCountry || undefined,
      returnUrl: form.returnUrl || undefined, webhookUrl: form.webhookUrl || undefined
    })
    if (data.data.signingKeyPlaintext) { newKey.value = data.data.signingKeyPlaintext; showKey.value = true }
    showCreate.value = false
    toast.add({ severity: 'success', summary: 'Shop Created', life: 3000 })
    load(0)
  } catch (e: any) {
    toast.add({ severity: 'error', summary: e?.response?.data?.message ?? 'Error', life: 4000 })
  } finally { saving.value = false }
}

async function toggleStatus(shop: ShopResponse) {
  const next = shop.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'
  try {
    await shopApi.updateStatus(shop.id, next)
    shop.status = next as any
  } catch { /* ignore */ }
}

function onPage(e: any) { pageSize.value = e.rows; load(e.page) }

onMounted(() => load())

const InfoRow = defineComponent({
  props: ['label', 'value', 'mono'],
  template: `<div class="flex justify-between items-center py-1.5 border-b border-slate-100 last:border-0 gap-2">
    <span class="text-xs text-slate-400 flex-shrink-0">{{ label }}</span>
    <span :class="['text-xs font-medium text-slate-700 text-right truncate max-w-[180px]', mono ? 'font-mono' : '']">{{ value }}</span>
  </div>`
})
</script>

<style scoped>
.slide-right-enter-active, .slide-right-leave-active { transition: all 0.2s ease }
.slide-right-enter-from, .slide-right-leave-to { opacity: 0; transform: translateX(20px) }
</style>
