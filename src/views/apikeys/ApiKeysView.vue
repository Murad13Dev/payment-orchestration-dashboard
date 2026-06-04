<template>
  <div class="flex flex-col h-full">

    <!-- ── Header ─────────────────────────────────────────────────────────── -->
    <div class="flex items-center justify-between mb-4">
      <div>
        <h1 class="text-2xl font-bold text-slate-800">API Keys</h1>
        <p class="text-slate-500 text-sm mt-0.5">Manage merchant API access keys across all shops</p>
      </div>
      <Button label="Create API Key" icon="pi pi-plus" size="small" @click="openCreate" />
    </div>

    <!-- ── Stats row ──────────────────────────────────────────────────────── -->
    <div class="grid grid-cols-3 gap-3 mb-4">
      <div class="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
        <div class="w-9 h-9 rounded-lg bg-blue-100 flex items-center justify-center">
          <i class="pi pi-key text-blue-600 text-sm" />
        </div>
        <div>
          <p class="text-xl font-bold text-slate-800">{{ total }}</p>
          <p class="text-xs text-slate-400">Total Keys</p>
        </div>
      </div>
      <div class="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
        <div class="w-9 h-9 rounded-lg bg-emerald-100 flex items-center justify-center">
          <i class="pi pi-check text-emerald-600 text-sm" />
        </div>
        <div>
          <p class="text-xl font-bold text-emerald-700">{{ activeCount }}</p>
          <p class="text-xs text-slate-400">Active</p>
        </div>
      </div>
      <div class="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
        <div class="w-9 h-9 rounded-lg bg-red-100 flex items-center justify-center">
          <i class="pi pi-ban text-red-500 text-sm" />
        </div>
        <div>
          <p class="text-xl font-bold text-red-600">{{ disabledCount }}</p>
          <p class="text-xs text-slate-400">Disabled</p>
        </div>
      </div>
    </div>

    <!-- ── Filters ────────────────────────────────────────────────────────── -->
    <div class="flex gap-2 mb-4 flex-wrap">
      <!-- Status tabs -->
      <div class="flex bg-slate-100 rounded-xl p-1 gap-0.5">
        <button v-for="tab in statusTabs" :key="tab.value ?? 'all'"
                :class="['px-3 py-1.5 rounded-lg text-xs font-semibold transition-all',
                  statusFilter === tab.value
                    ? 'bg-white shadow-sm text-slate-800'
                    : 'text-slate-500 hover:text-slate-700']"
                @click="statusFilter = tab.value; load(0)">
          {{ tab.label }}
        </button>
      </div>
      <div class="relative flex-1 min-w-[180px] max-w-xs">
        <i class="pi pi-search absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs pointer-events-none" />
        <input v-model="search" type="text" placeholder="Search by key name…"
               class="w-full pl-8 pr-3 py-2 text-sm border border-slate-200 rounded-lg outline-none focus:border-blue-400 bg-white"
               @keyup.enter="load(0)" />
      </div>
      <button class="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
              @click="load(0)">Search</button>
    </div>

    <!-- ── Split panel ────────────────────────────────────────────────────── -->
    <div class="flex gap-4 flex-1 min-h-0">

      <!-- Left: table -->
      <div :class="['transition-all duration-300 overflow-auto', selected ? 'w-[58%]' : 'w-full']">
        <div class="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <DataTable :value="items" :loading="loading" :rows="pageSize" :total-records="total"
                     lazy paginator row-hover class="cursor-pointer" data-key="id"
                     :row-class="r => r.id === selected?.id ? 'bg-blue-50' : ''"
                     @page="e => load(e.page)" @row-click="e => selectRow(e.data)">

            <Column header="Name / Public Key" style="min-width:180px">
              <template #body="{ data }">
                <div>
                  <p class="font-semibold text-sm text-slate-800">{{ data.name || 'API Key' }}</p>
                  <code class="text-xs text-slate-400 font-mono">{{ data.publicKey || '—' }}</code>
                </div>
              </template>
            </Column>

            <Column header="Secret" style="width:160px">
              <template #body="{ data }">
                <code class="text-xs bg-slate-100 px-2 py-0.5 rounded font-mono text-slate-500">
                  {{ data.secretKeyMasked }}
                </code>
              </template>
            </Column>

            <Column field="shopName" header="Shop">
              <template #body="{ data }">
                <span class="text-sm text-slate-600">{{ data.shopName || '—' }}</span>
              </template>
            </Column>

            <Column header="Status" style="width:110px">
              <template #body="{ data }">
                <Tag :value="data.status" :severity="data.status === 'ACTIVE' ? 'success' : 'danger'" />
              </template>
            </Column>

            <Column header="Last Used" style="width:130px">
              <template #body="{ data }">
                <span class="text-xs text-slate-400">{{ data.lastUsedAt ? fmtDate(data.lastUsedAt) : 'Never' }}</span>
              </template>
            </Column>

            <Column header="Created" style="width:120px">
              <template #body="{ data }">
                <span class="text-xs text-slate-400">{{ fmtDate(data.createdAt) }}</span>
              </template>
            </Column>

            <Column header="" style="width:90px">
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
              <div class="text-center py-12 text-slate-400">No API keys found</div>
            </template>
          </DataTable>
        </div>
      </div>

      <!-- Right: detail panel -->
      <Transition name="slide-right">
        <div v-if="selected" class="w-[42%] flex-shrink-0 overflow-auto">
          <div class="bg-white rounded-xl border border-slate-200 h-full p-5">

            <div class="flex items-start justify-between mb-5">
              <div>
                <h3 class="font-bold text-slate-800 text-base">{{ selected.name || 'API Key' }}</h3>
                <p class="text-xs text-slate-500 mt-0.5">{{ selected.shopName }}</p>
              </div>
              <div class="flex gap-1">
                <Tag :value="selected.status" :severity="selected.status === 'ACTIVE' ? 'success' : 'danger'" />
                <Button icon="pi pi-times" text rounded size="small" class="ml-1" @click="selected = null" />
              </div>
            </div>

            <div class="space-y-3">
              <!-- Public key -->
              <div class="bg-slate-50 rounded-xl p-3">
                <p class="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1.5">Public Key</p>
                <div class="flex items-center gap-2">
                  <code class="flex-1 text-xs font-mono text-slate-700 break-all">{{ selected.publicKey || '—' }}</code>
                  <button v-if="selected.publicKey"
                          class="flex-shrink-0 text-slate-400 hover:text-blue-500 transition-colors"
                          @click="copy(selected.publicKey!)">
                    <i class="pi pi-copy text-xs" />
                  </button>
                </div>
              </div>

              <!-- Secret key (masked) -->
              <div class="bg-slate-50 rounded-xl p-3">
                <p class="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1.5">Secret Key</p>
                <code class="text-xs font-mono text-slate-500">{{ selected.secretKeyMasked }}</code>
                <p class="text-[10px] text-slate-400 mt-1">Full secret only shown once at creation</p>
              </div>

              <!-- One-time secret if available -->
              <div v-if="selected.secretKeyPlaintext" class="bg-amber-50 border border-amber-200 rounded-xl p-3">
                <p class="text-xs font-semibold text-amber-700 mb-1.5">⚠️ Save this secret now!</p>
                <div class="flex items-center gap-2">
                  <code class="flex-1 text-xs font-mono text-amber-800 break-all">{{ selected.secretKeyPlaintext }}</code>
                  <button class="flex-shrink-0 text-amber-600 hover:text-amber-800 transition-colors"
                          @click="copy(selected.secretKeyPlaintext!)">
                    <i class="pi pi-copy text-xs" />
                  </button>
                </div>
              </div>

              <!-- Details -->
              <div class="space-y-0">
                <InfoRow label="Shop"     :value="selected.shopName ?? '—'" />
                <InfoRow label="Created"  :value="fmtDate(selected.createdAt)" />
                <InfoRow label="Last Used":value="selected.lastUsedAt ? fmtDate(selected.lastUsedAt) : 'Never'" />
              </div>

              <!-- Actions -->
              <div class="pt-2">
                <Button
                  :label="selected.status === 'ACTIVE' ? 'Disable Key' : 'Enable Key'"
                  :severity="selected.status === 'ACTIVE' ? 'danger' : 'success'"
                  outlined class="w-full" size="small"
                  @click="toggleStatus(selected)"
                />
              </div>
            </div>
          </div>
        </div>
      </Transition>
    </div>

    <!-- Create Dialog -->
    <Dialog v-model:visible="showCreate" header="Create API Key" :modal="true" :style="{ width: '440px' }">
      <form class="pt-2 flex flex-col gap-4" @submit.prevent="handleCreate">
        <div class="flex flex-col gap-1.5">
          <label class="text-sm font-medium text-slate-700">Shop *</label>
          <Select v-model="form.shopId" :options="shops" option-label="name" option-value="id"
                  placeholder="Select shop" required />
        </div>
        <div class="flex flex-col gap-1.5">
          <label class="text-sm font-medium text-slate-700">Key Name *</label>
          <InputText v-model="form.name" required placeholder="e.g. Production API Key" />
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <Button label="Cancel" severity="secondary" text @click="showCreate = false" />
          <Button label="Create" type="submit" :loading="saving" />
        </div>
      </form>
    </Dialog>

    <!-- One-time key dialog -->
    <Dialog v-model:visible="showNewKey" header="⚠️ API Key Created — Save Now"
            :modal="true" :style="{ width: '500px' }" :closable="false">
      <div class="pt-2 space-y-4">
        <p class="text-sm text-amber-700 bg-amber-50 p-3 rounded-xl border border-amber-200">
          This secret key will <strong>not be shown again</strong>. Copy and store it securely.
        </p>
        <div class="space-y-3">
          <div>
            <p class="text-xs text-slate-400 mb-1">Public Key</p>
            <code class="text-sm font-mono text-slate-700 bg-slate-100 px-3 py-2 rounded-lg block break-all">{{ newKeyData.publicKey }}</code>
          </div>
          <div>
            <p class="text-xs text-slate-400 mb-1">Secret Key</p>
            <div class="flex items-center gap-2 bg-slate-900 rounded-xl px-3 py-2.5">
              <code class="flex-1 text-sm font-mono text-emerald-400 break-all">{{ newKeyData.secret }}</code>
              <button class="flex-shrink-0 text-emerald-400 hover:text-emerald-300 transition-colors"
                      @click="copy(newKeyData.secret)">
                <i class="pi pi-copy" />
              </button>
            </div>
          </div>
        </div>
        <div class="flex justify-end">
          <Button label="I've saved the secret key" @click="showNewKey = false" />
        </div>
      </div>
    </Dialog>

  </div>
</template>

<script setup lang="ts">
import { ref, computed, reactive, onMounted, defineComponent, h } from 'vue'
import { useToast }   from 'primevue/usetoast'
import { apiKeyApi }  from '@/api/apiKeys'
import { shopApi }    from '@/api/shops'
import type { ApiKeyResponse } from '@/types'
import DataTable from 'primevue/datatable'
import Column   from 'primevue/column'
import Button   from 'primevue/button'
import InputText from 'primevue/inputtext'
import Select   from 'primevue/select'
import Dialog   from 'primevue/dialog'
import Tag      from 'primevue/tag'

const toast = useToast()

const items    = ref<ApiKeyResponse[]>([])
const total    = ref(0)
const loading  = ref(false)
const saving   = ref(false)
const showCreate  = ref(false)
const showNewKey  = ref(false)
const selected    = ref<ApiKeyResponse | null>(null)
const page        = ref(0)
const pageSize    = ref(20)
const search      = ref('')
const statusFilter = ref<string | null>(null)
const shops        = ref<any[]>([])
const newKeyData   = ref({ publicKey: '', secret: '' })
const form         = reactive({ shopId: '', name: '' })

const statusTabs = [
  { label: 'All',      value: null      },
  { label: 'Active',   value: 'ACTIVE'  },
  { label: 'Disabled', value: 'DISABLED'}
]

const activeCount   = computed(() => items.value.filter(k => k.status === 'ACTIVE').length)
const disabledCount = computed(() => items.value.filter(k => k.status !== 'ACTIVE').length)

async function load(p = page.value) {
  page.value = p; loading.value = true
  try {
    const params: any = { page: p, size: pageSize.value }
    if (statusFilter.value) params.status = statusFilter.value
    const { data } = await apiKeyApi.list(params)
    items.value = data.data.content
    total.value = data.data.totalElements
  } finally { loading.value = false }
}

function selectRow(item: ApiKeyResponse) {
  selected.value = selected.value?.id === item.id ? null : item
}

async function openCreate() {
  if (!shops.value.length) {
    const { data } = await shopApi.list({ size: 100 })
    shops.value = data.data.content
  }
  Object.assign(form, { shopId: '', name: '' })
  showCreate.value = true
}

async function handleCreate() {
  saving.value = true
  try {
    const { data } = await apiKeyApi.create({ shopId: form.shopId, name: form.name })
    showCreate.value = false
    if (data.data.secretKeyPlaintext) {
      newKeyData.value = { publicKey: data.data.publicKey ?? '', secret: data.data.secretKeyPlaintext }
      showNewKey.value = true
    }
    toast.add({ severity: 'success', summary: 'API Key Created', life: 3000 })
    load(0)
  } catch (e: any) {
    toast.add({ severity: 'error', summary: e?.response?.data?.message ?? 'Error', life: 4000 })
  } finally { saving.value = false }
}

async function toggleStatus(key: ApiKeyResponse) {
  const next = key.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE'
  try {
    await apiKeyApi.updateStatus(key.id, next)
    key.status = next as any
    if (selected.value?.id === key.id) selected.value = { ...key, status: next as any }
    toast.add({ severity: 'success', summary: `Key ${next === 'ACTIVE' ? 'enabled' : 'disabled'}`, life: 2000 })
  } catch { /* ignore */ }
}

async function copy(text: string) {
  await navigator.clipboard.writeText(text)
  toast.add({ severity: 'success', summary: 'Copied', life: 1500 })
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

onMounted(() => load())

const InfoRow = defineComponent({
  props: ['label', 'value'],
  template: `<div class="flex justify-between items-center py-1.5 border-b border-slate-100 last:border-0 gap-2">
    <span class="text-xs text-slate-400">{{ label }}</span>
    <span class="text-xs font-medium text-slate-700">{{ value }}</span>
  </div>`
})
</script>

<style scoped>
.slide-right-enter-active, .slide-right-leave-active { transition: all 0.2s ease }
.slide-right-enter-from, .slide-right-leave-to { opacity: 0; transform: translateX(20px) }
</style>
