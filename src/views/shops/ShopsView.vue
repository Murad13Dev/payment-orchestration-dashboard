<template>
  <div class="flex flex-col h-full">

    <!-- ── Header ─────────────────────────────────────────────────────────── -->
    <PageHeader icon="pi-shopping-bag" title="Shops" subtitle="Manage and configure shops as your payment systems">
      <Button label="Export" icon="pi pi-download" severity="secondary" outlined :disabled="!items.length" @click="exportCsv" />
      <Button label="New Shop" icon="pi pi-plus" @click="openCreate" />
    </PageHeader>

    <!-- ── Filters ────────────────────────────────────────────────────────── -->
    <div class="filter-bar">
      <IconField class="flex-1 min-w-[180px] max-w-xs">
        <InputIcon class="pi pi-search" />
        <InputText v-model="search" placeholder="Search by shop name…"
                   class="w-full" @keyup.enter="load(0)" />
      </IconField>
      <Select v-model="statusFilter"
              :options="[{label:'Active',value:'ACTIVE'},{label:'Inactive',value:'INACTIVE'}]"
              option-label="label" option-value="value"
              placeholder="All Statuses" show-clear class="w-40" @change="load(0)" />
      <Button icon="pi pi-search" label="Search" @click="load(0)" />
      <Button v-if="search || statusFilter" icon="pi pi-times" severity="secondary" text
              @click="search=''; statusFilter=''; load(0)" />
    </div>

    <!-- ── Split panel ────────────────────────────────────────────────────── -->
    <div class="flex flex-col lg:flex-row gap-4 flex-1 min-h-0">

      <!-- Left: table -->
      <div :class="['transition-all duration-300 overflow-x-auto overflow-y-auto', selected ? 'lg:w-[50%]' : 'w-full']">
        <div class="table-card">
          <DataTable :value="items" :loading="loading" :rows="pageSize" :total-records="total"
                     lazy paginator row-hover class="cursor-pointer"
                     :row-class="r => r.id === selected?.id ? '!bg-blue-50' : ''"
                     @page="e => load(e.page)" @row-click="e => selectRow(e.data)">

            <!-- 1. Shop name + icon -->
            <Column header="Shop" style="min-width:200px">
              <template #body="{ data }">
                <div class="flex items-center gap-2.5">
                  <!-- Colored initial badge -->
                  <div class="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                       :style="{background: shopColor(data.name)}">
                    {{ data.name.charAt(0).toUpperCase() }}
                  </div>
                  <div class="min-w-0">
                    <p class="text-sm font-semibold truncate" style="color:#f1f5f9">{{ data.displayName || data.name }}</p>
                    <p v-if="data.url" class="text-[11px] truncate" style="color:#475569">{{ data.url }}</p>
                  </div>
                </div>
              </template>
            </Column>

            <!-- 2. Country with flag -->
            <Column header="Country" style="width:150px">
              <template #body="{ data }">
                <div v-if="data.addressCountry" class="flex items-center gap-1.5">
                  <FlagImg :code="data.addressCountry" size="sm" />
                  <span class="text-xs font-medium" style="color:#cbd5e1">{{ countryName(data.addressCountry) }}</span>
                </div>
                <span v-else class="text-xs" style="color:#64748b">—</span>
              </template>
            </Column>

            <!-- 3. Merchant link -->
            <Column header="Merchant">
              <template #body="{ data }">
                <button class="text-sm font-medium text-blue-400 hover:text-blue-300 hover:underline transition-colors text-left"
                        @click.stop="router.push(`/merchants/${data.merchantId}`)">
                  {{ data.merchantName }}
                </button>
              </template>
            </Column>

            <!-- 5. Created -->
            <Column header="Created" style="width:110px">
              <template #body="{ data }">
                <span class="text-xs" style="color:#94a3b8">{{ fmtDate(data.createdAt) }}</span>
              </template>
            </Column>

            <!-- 6. Status -->
            <Column header="Status" style="width:100px">
              <template #body="{ data }">
                <Tag :value="data.status" :severity="data.status==='ACTIVE'?'success':'warn'" />
              </template>
            </Column>

            <!-- 7. Actions -->
            <Column header="" style="width:80px">
              <template #body="{ data }">
                <div class="flex items-center gap-1" @click.stop>
                  <Button :icon="data.status==='ACTIVE'?'pi pi-ban':'pi pi-check'"
                          :severity="data.status==='ACTIVE'?'danger':'success'"
                          text rounded size="small" @click="toggleStatus(data)" />
                  <i class="pi pi-angle-right" style="color:#64748b"/>
                </div>
              </template>
            </Column>

            <template #empty>
              <EmptyState icon="pi-shopping-bag" title="No shops found"
                          message="Try a different search or status filter, or create a new shop." />
            </template>
          </DataTable>
        </div>
      </div>

      <!-- Right: detail panel -->
      <Transition name="slide-right">
        <div v-if="selected" class="w-full lg:w-[50%] flex-shrink-0 overflow-auto">
          <div class="h-full flex flex-col" style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:14px">

            <!-- Panel header -->
            <div class="p-4 sticky top-0 z-10" style="border-bottom:1px solid rgba(255,255,255,0.07);background:rgba(6,11,24,0.95)">
              <div class="flex items-start justify-between">
                <div class="flex items-start gap-3 min-w-0">
                  <div class="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold flex-shrink-0"
                       :style="{background: shopColor(selected.name)}">
                    {{ selected.name.charAt(0).toUpperCase() }}
                  </div>
                  <div class="min-w-0">
                    <div class="flex items-center gap-2 flex-wrap">
                      <h3 class="font-bold text-base truncate" style="color:#f1f5f9">{{ selected.displayName || selected.name }}</h3>
                      <Tag :value="selected.status" :severity="selected.status==='ACTIVE'?'success':'warn'" />
                    </div>
                    <button class="text-xs text-blue-400 hover:text-blue-300 hover:underline mt-0.5"
                            @click="router.push(`/merchants/${selected.merchantId}`)">
                      {{ selected.merchantName }}
                    </button>
                  </div>
                </div>
                <div class="flex gap-1 flex-shrink-0 ml-2">
                  <Button label="Edit" icon="pi pi-pencil" text size="small"
                          @click="router.push(`/shops/${selected.id}`)" />
                  <Button icon="pi pi-times" text rounded size="small" @click="selected=null" />
                </div>
              </div>
            </div>

            <!-- Info + Quick Settings -->
            <div class="p-4 flex-1 overflow-auto space-y-4">
              <div class="space-y-0 rounded-xl px-3 py-1" style="background:rgba(255,255,255,0.03)">
                <InfoRow label="Shop Name"    :value="selected.name" />
                <InfoRow label="Display Name" :value="selected.displayName ?? '—'" />
                <InfoRow label="Domain"       :value="selected.url ?? '—'" />
                <InfoRow label="Country">
                  <div v-if="selected.addressCountry" class="flex items-center gap-1.5">
                    <FlagImg :code="selected.addressCountry" size="sm" />
                    <span class="text-xs font-medium" style="color:#cbd5e1">{{ countryName(selected.addressCountry) }}</span>
                  </div>
                  <span v-else class="text-xs" style="color:#475569">—</span>
                </InfoRow>
                <InfoRow label="Return URL"   :value="selected.returnUrl ?? '—'" />
                <InfoRow label="Webhook URL"  :value="selected.webhookUrl ?? '—'" />
                <InfoRow label="Merchant">
                  <button class="text-xs text-blue-400 hover:text-blue-300 font-medium"
                          @click="router.push(`/merchants/${selected.merchantId}`)">
                    {{ selected.merchantName }}
                  </button>
                </InfoRow>
              </div>

              <div>
                <p class="text-xs font-bold uppercase tracking-wider mb-2.5" style="color:#475569">Quick Settings</p>
                <div v-if="checkoutSettings" class="space-y-2.5">
                  <ToggleRow label="Skip Checkout Page"
                             :value="checkoutSettings.skipCheckoutPage"
                             @change="patchCheckout('skipCheckoutPage', $event)" />
                  <ToggleRow label="Show Logo"
                             :value="checkoutSettings.showLogo"
                             @change="patchCheckout('showLogo', $event)" />
                  <ToggleRow label="Show Shop Info"
                             :value="checkoutSettings.showShopInfo"
                             @change="patchCheckout('showShopInfo', $event)" />
                  <ToggleRow label="Show Decline Reason"
                             :value="checkoutSettings.showDeclineReason"
                             @change="patchCheckout('showDeclineReason', $event)" />
                </div>
                <div v-else class="text-xs" style="color:#475569">Loading settings…</div>
              </div>

              <Button label="Open Full Shop Settings →" icon="pi pi-arrow-up-right"
                      size="small" class="w-full"
                      @click="router.push(`/shops/${selected.id}`)" />
            </div>
          </div>
        </div>
      </Transition>
    </div>

    <!-- Create dialog -->
    <Dialog v-model:visible="showCreate" header="Create Shop" :modal="true" :style="{width:'560px'}">
      <form class="pt-2" @submit.prevent="handleCreate">
        <div class="grid grid-cols-2 gap-4">
          <div class="col-span-2 flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Merchant *</label>
            <Select v-model="form.merchantId" :options="merchants" option-label="name" option-value="id"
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
            <label class="text-sm font-medium text-slate-700">Shop State</label>
            <Select v-model="form.status" :options="shopStatusOpts" option-label="label" option-value="value" />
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
          <Button label="Cancel" severity="secondary" text @click="showCreate=false" />
          <Button label="Create Shop" type="submit" :loading="saving" />
        </div>
      </form>
    </Dialog>

    <!-- One-time key dialog -->
    <Dialog v-model:visible="showKey" header="⚠️ Signing Key — Save Now"
            :modal="true" :closable="false" :style="{width:'500px'}">
      <div class="pt-2 space-y-4">
        <p class="text-sm text-amber-700 bg-amber-50 p-3 rounded-xl border border-amber-200">
          This signing key will <strong>not be shown again</strong>. Copy and store securely.
        </p>
        <div class="bg-slate-900 rounded-xl p-4 font-mono text-sm text-emerald-400 break-all select-all">{{ newKey }}</div>
        <div class="flex justify-end">
          <Button label="I've saved the key" @click="showKey=false" />
        </div>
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
import type { ShopResponse, CheckoutSettingsResponse } from '@/types'
import { countryName } from '@/composables/useBrand'
import FlagImg from '@/components/FlagImg.vue'
import PageHeader from '@/components/ui/PageHeader.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import { exportToCsv } from '@/composables/useCsvExport'
import DataTable  from 'primevue/datatable'
import Column     from 'primevue/column'
import Button     from 'primevue/button'
import InputText  from 'primevue/inputtext'
import IconField  from 'primevue/iconfield'
import InputIcon  from 'primevue/inputicon'
import Select     from 'primevue/select'
import Dialog     from 'primevue/dialog'
import Tag        from 'primevue/tag'
import ToggleSwitch from 'primevue/toggleswitch'

const router = useRouter()
const toast  = useToast()

const items    = ref<ShopResponse[]>([])
const merchants  = ref<any[]>([])
const total    = ref(0)
const loading  = ref(false)
const saving   = ref(false)
const showCreate = ref(false)
const showKey    = ref(false)
const newKey     = ref('')
const selected   = ref<ShopResponse | null>(null)
const checkoutSettings = ref<CheckoutSettingsResponse | null>(null)
const page       = ref(0)
const pageSize   = ref(20)
const search     = ref('')
const statusFilter = ref('')

const form = reactive({
  merchantId:'', name:'', displayName:'', status:'ACTIVE',
  url:'', addressCountry:'', returnUrl:'', webhookUrl:''
})
const shopStatusOpts = [{ label:'Active', value:'ACTIVE' }, { label:'Inactive', value:'INACTIVE' }]

// Deterministic color from shop name
function shopColor(name: string): string {
  const palette = ['#6366f1','#3b82f6','#0ea5e9','#10b981','#f59e0b','#ef4444','#8b5cf6','#ec4899','#14b8a6','#f97316']
  let hash = 0
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash)
  return palette[Math.abs(hash) % palette.length]
}

async function load(p = page.value) {
  page.value = p; loading.value = true
  try {
    const params: any = { page:p, size:pageSize.value }
    if (search.value)       params.search = search.value
    if (statusFilter.value) params.status = statusFilter.value
    const { data } = await shopApi.list(params)
    items.value = data.data.content
    total.value = data.data.totalElements
  } finally { loading.value = false }
}

function selectRow(item: ShopResponse) {
  if (selected.value?.id === item.id) { selected.value=null; return }
  selected.value = item
  checkoutSettings.value = null
  loadCheckoutSettings(item.id)
}

async function loadCheckoutSettings(shopId: string) {
  try {
    const { data } = await shopApi.getCheckoutSettings(shopId)
    checkoutSettings.value = data.data
  } catch { /* ignore */ }
}

async function patchCheckout(field: string, val: boolean) {
  if (!selected.value || !checkoutSettings.value) return
  try {
    const { data } = await shopApi.updateCheckoutSettings(selected.value.id, { [field]: val });
    (checkoutSettings.value as any)[field] = val
  } catch { /* ignore */ }
}

function exportCsv() {
  exportToCsv('shops', items.value, [
    { key: 'name', label: 'Name' }, { key: 'displayName', label: 'Display Name' },
    { key: 'merchantName', label: 'Merchant' }, { key: 'addressCountry', label: 'Country' },
    { key: 'url', label: 'URL' }, { key: 'status', label: 'Status' }, { key: 'createdAt', label: 'Created' },
  ])
}

async function openCreate() {
  if (!merchants.value.length) {
    const { data } = await merchantApi.list({ size:100 })
    merchants.value = data.data.content
  }
  Object.assign(form, { merchantId:'', name:'', displayName:'', status:'ACTIVE', url:'', addressCountry:'', returnUrl:'', webhookUrl:'' })
  showCreate.value = true
}

async function handleCreate() {
  saving.value = true
  try {
    const { data } = await shopApi.create({ ...form, merchantId: form.merchantId })
    if (data.data.signingKeyPlaintext) { newKey.value = data.data.signingKeyPlaintext; showKey.value = true }
    showCreate.value = false
    toast.add({ severity:'success', summary:'Shop Created', life:3000 })
    load(0)
  } catch (e: any) {
    const d = e?.response?.data
    const detail = d?.data ? Object.entries(d.data).map(([k, v]) => `${k}: ${v}`).join(', ') : undefined
    toast.add({ severity: 'error', summary: d?.message ?? 'Error', detail, life: 6000 })
  } finally { saving.value = false }
}

async function toggleStatus(shop: ShopResponse) {
  const next = shop.status==='ACTIVE'?'INACTIVE':'ACTIVE'
  try {
    await shopApi.updateStatus(shop.id, next)
    shop.status = next as any
  } catch { /* ignore */ }
}

function fmtDate(iso?: string) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-GB', { day:'2-digit', month:'short', year:'numeric' })
}

onMounted(() => load())

// ── Inline components ─────────────────────────────────────────────────────────

const InfoRow = defineComponent({
  props: ['label','value'],
  setup(props, { slots }) {
    return () => h('div', { class:'flex items-center justify-between py-1.5 last:border-0 gap-2', style:'border-bottom:1px solid rgba(255,255,255,0.06)' }, [
      h('span', { class:'text-xs flex-shrink-0', style:'color:#475569' }, props.label),
      slots.default
        ? h('div', {}, slots.default())
        : h('span', { class:'text-xs font-medium text-right truncate max-w-[180px]', style:'color:#cbd5e1' }, props.value ?? '—')
    ])
  }
})

const ToggleRow = defineComponent({
  props: ['label', 'value'],
  emits: ['change'],
  setup(props, { emit }) {
    return () => h('div', { class:'flex items-center justify-between' }, [
      h('span', { class:'text-xs font-medium', style:'color:#94a3b8' }, props.label),
      h(ToggleSwitch, {
        modelValue: props.value,
        'onUpdate:modelValue': (v: boolean) => emit('change', v)
      })
    ])
  }
})
</script>

<style scoped>
.slide-right-enter-active,.slide-right-leave-active{transition:all .2s ease}
.slide-right-enter-from,.slide-right-leave-to{opacity:0;transform:translateX(20px)}
</style>
