<template>
  <div class="flex flex-col h-full">

    <!-- ── Header ─────────────────────────────────────────────────────────── -->
    <div class="flex items-center justify-between mb-4">
      <div>
        <h1 class="text-2xl font-bold" style="color:#f1f5f9">API Keys</h1>
        <p class="text-sm mt-0.5" style="color:#64748b">Manage merchant API access keys across all shops</p>
      </div>
      <Button label="Create API Key" icon="pi pi-plus" size="small" @click="openCreate" />
    </div>

    <!-- ── Stats row ──────────────────────────────────────────────────────── -->
    <div class="grid grid-cols-3 gap-3 mb-4">
      <div class="rounded-xl p-4 flex items-center gap-3" style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08)">
        <div class="w-9 h-9 rounded-lg flex items-center justify-center" style="background:rgba(59,130,246,0.15)">
          <i class="pi pi-key text-blue-400 text-sm" />
        </div>
        <div>
          <p class="text-xl font-bold" style="color:#f1f5f9">{{ total }}</p>
          <p class="text-xs" style="color:#475569">Total Keys</p>
        </div>
      </div>
      <div class="rounded-xl p-4 flex items-center gap-3" style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08)">
        <div class="w-9 h-9 rounded-lg flex items-center justify-center" style="background:rgba(16,185,129,0.15)">
          <i class="pi pi-check text-emerald-400 text-sm" />
        </div>
        <div>
          <p class="text-xl font-bold text-emerald-400">{{ activeCount }}</p>
          <p class="text-xs" style="color:#475569">Active</p>
        </div>
      </div>
      <div class="rounded-xl p-4 flex items-center gap-3" style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08)">
        <div class="w-9 h-9 rounded-lg flex items-center justify-center" style="background:rgba(239,68,68,0.15)">
          <i class="pi pi-ban text-red-400 text-sm" />
        </div>
        <div>
          <p class="text-xl font-bold text-red-400">{{ disabledCount }}</p>
          <p class="text-xs" style="color:#475569">Disabled</p>
        </div>
      </div>
    </div>

    <!-- ── Filters ────────────────────────────────────────────────────────── -->
    <div class="flex gap-2 mb-4 flex-wrap">
      <!-- Status tabs -->
      <div class="flex p-1 gap-0.5" style="background:rgba(255,255,255,0.06);border-radius:12px">
        <button v-for="tab in statusTabs" :key="tab.value ?? 'all'"
                class="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all"
                :style="statusFilter === tab.value
                  ? 'background:rgba(255,255,255,0.1);color:#f1f5f9'
                  : 'color:#475569'"
                @click="statusFilter = tab.value; load(0)">
          {{ tab.label }}
        </button>
      </div>
      <IconField class="flex-1 min-w-[180px] max-w-xs">
        <InputIcon class="pi pi-search" />
        <InputText v-model="search" placeholder="Search by key name…"
                   class="w-full" @keyup.enter="load(0)" />
      </IconField>
      <Button icon="pi pi-search" label="Search" @click="load(0)" />
    </div>

    <!-- ── Split panel ────────────────────────────────────────────────────── -->
    <div class="flex gap-4 flex-1 min-h-0">

      <!-- Left: table -->
      <div :class="['transition-all duration-300 overflow-auto', selected ? 'w-[58%]' : 'w-full']">
        <div class="overflow-hidden" style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:14px">
          <DataTable :value="items" :loading="loading" :rows="pageSize" :total-records="total"
                     lazy paginator row-hover class="cursor-pointer" data-key="id"
                     :row-class="r => r.id === selected?.id ? 'bg-blue-50' : ''"
                     @page="e => load(e.page)" @row-click="e => selectRow(e.data)">

            <Column header="Name / Public Key" style="min-width:180px">
              <template #body="{ data }">
                <div>
                  <p class="font-semibold text-sm" style="color:#f1f5f9">{{ data.name || 'API Key' }}</p>
                  <code class="text-xs font-mono" style="color:#475569">{{ data.publicKey || '—' }}</code>
                </div>
              </template>
            </Column>

            <Column header="Secret" style="width:160px">
              <template #body="{ data }">
                <code class="text-xs px-2 py-0.5 rounded font-mono" style="background:rgba(255,255,255,0.06);color:#94a3b8">
                  {{ data.secretKeyMasked }}
                </code>
              </template>
            </Column>

            <Column field="shopName" header="Shop">
              <template #body="{ data }">
                <span class="text-sm" style="color:#94a3b8">{{ data.shopName || '—' }}</span>
              </template>
            </Column>

            <Column header="Status" style="width:110px">
              <template #body="{ data }">
                <Tag :value="data.status" :severity="data.status === 'ACTIVE' ? 'success' : 'danger'" />
              </template>
            </Column>

            <Column header="Last Used" style="width:130px">
              <template #body="{ data }">
                <span class="text-xs" style="color:#475569">{{ data.lastUsedAt ? fmtDate(data.lastUsedAt) : 'Never' }}</span>
              </template>
            </Column>

            <Column header="Created" style="width:120px">
              <template #body="{ data }">
                <span class="text-xs" style="color:#475569">{{ fmtDate(data.createdAt) }}</span>
              </template>
            </Column>

            <Column header="" style="width:90px">
              <template #body="{ data }">
                <div class="flex items-center gap-1" @click.stop>
                  <Button :icon="data.status === 'ACTIVE' ? 'pi pi-ban' : 'pi pi-check'"
                          :severity="data.status === 'ACTIVE' ? 'danger' : 'success'"
                          text rounded size="small" @click="toggleStatus(data)" />
                  <i class="pi pi-angle-right" style="color:#1e293b" />
                </div>
              </template>
            </Column>

            <template #empty>
              <div class="text-center py-12" style="color:#475569">No API keys found</div>
            </template>
          </DataTable>
        </div>
      </div>

      <!-- Right: detail panel -->
      <Transition name="slide-right">
        <div v-if="selected" class="w-[42%] flex-shrink-0 overflow-auto">
          <div class="h-full p-5" style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:14px">

            <div class="flex items-start justify-between mb-5">
              <div>
                <h3 class="font-bold text-base" style="color:#f1f5f9">{{ selected.name || 'API Key' }}</h3>
                <p class="text-xs mt-0.5" style="color:#64748b">{{ selected.shopName }}</p>
              </div>
              <div class="flex gap-1">
                <Tag :value="selected.status" :severity="selected.status === 'ACTIVE' ? 'success' : 'danger'" />
                <Button icon="pi pi-times" text rounded size="small" class="ml-1" @click="selected = null" />
              </div>
            </div>

            <div class="space-y-3">
              <!-- Public key -->
              <div class="rounded-xl p-3" style="background:rgba(255,255,255,0.04)">
                <p class="text-xs font-semibold uppercase tracking-wide mb-1.5" style="color:#475569">Public Key</p>
                <div class="flex items-center gap-2">
                  <code class="flex-1 text-xs font-mono break-all" style="color:#cbd5e1">{{ selected.publicKey || '—' }}</code>
                  <button v-if="selected.publicKey"
                          class="flex-shrink-0 hover:text-blue-400 transition-colors" style="color:#475569"
                          @click="copy(selected.publicKey!)">
                    <i class="pi pi-copy text-xs" />
                  </button>
                </div>
              </div>

              <!-- Secret key (masked) -->
              <div class="rounded-xl p-3" style="background:rgba(255,255,255,0.04)">
                <p class="text-xs font-semibold uppercase tracking-wide mb-1.5" style="color:#475569">Secret Key</p>
                <code class="text-xs font-mono" style="color:#94a3b8">{{ selected.secretKeyMasked }}</code>
                <p class="text-[10px] mt-1" style="color:#475569">Full secret only shown once at creation</p>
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
            <p class="text-xs mb-1" style="color:#475569">Public Key</p>
            <code class="text-sm font-mono px-3 py-2 rounded-lg block break-all" style="color:#cbd5e1;background:rgba(255,255,255,0.06)">{{ newKeyData.publicKey }}</code>
          </div>
          <div>
            <p class="text-xs mb-1" style="color:#475569">Secret Key</p>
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
import DataTable  from 'primevue/datatable'
import Column     from 'primevue/column'
import Button     from 'primevue/button'
import InputText  from 'primevue/inputtext'
import IconField  from 'primevue/iconfield'
import InputIcon  from 'primevue/inputicon'
import Select     from 'primevue/select'
import Dialog     from 'primevue/dialog'
import Tag        from 'primevue/tag'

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
  template: `<div class="flex justify-between items-center py-1.5 last:border-0 gap-2" style="border-bottom:1px solid rgba(255,255,255,0.06)">
    <span class="text-xs" style="color:#475569">{{ label }}</span>
    <span class="text-xs font-medium" style="color:#cbd5e1">{{ value }}</span>
  </div>`
})
</script>

<style scoped>
.slide-right-enter-active, .slide-right-leave-active { transition: all 0.2s ease }
.slide-right-enter-from, .slide-right-leave-to { opacity: 0; transform: translateX(20px) }
</style>
