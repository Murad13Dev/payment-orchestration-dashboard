<template>
  <div v-if="terminal">
    <!-- Header -->
    <div class="flex items-center gap-4 mb-6">
      <Button icon="pi pi-arrow-left" text rounded @click="router.push('/terminals')" />
      <div class="flex-1">
        <div class="flex items-center gap-3">
          <ProviderLogo :brand="terminal.providerBrand" size="md" />
          <h1 class="text-2xl font-bold text-slate-800">{{ terminal.name }}</h1>
          <Tag :value="terminal.status" :severity="terminal.status === 'ACTIVE' ? 'success' : 'danger'" />
        </div>
        <button
          class="text-purple-500 hover:text-purple-700 hover:underline text-sm transition-colors text-left mt-0.5"
          @click="router.push(`/providers/${terminal.providerId}`)"
        >{{ terminal.providerName }}</button>
      </div>
      <Button
        :label="terminal.status === 'ACTIVE' ? 'Disable' : 'Enable'"
        :severity="terminal.status === 'ACTIVE' ? 'danger' : 'success'"
        outlined size="small"
        :loading="toggling"
        @click="toggleStatus"
      />
    </div>

    <Tabs v-model:value="activeTab">
      <TabList>
        <Tab value="0">Overview</Tab>
        <Tab value="1">Connectors</Tab>
        <Tab value="2">Credentials</Tab>
      </TabList>

      <TabPanels>

        <!-- ── Overview ── -->
        <TabPanel value="0">
          <div class="max-w-lg bg-white rounded-xl border border-slate-200 p-5">
            <h3 class="font-semibold text-slate-700 mb-4">Terminal Information</h3>
            <div class="space-y-0">
              <InfoRow label="Name"           :value="terminal.name" />
              <InfoRow label="Provider Brand" :value="terminal.providerBrand" />
              <InfoRow label="Provider"       :value="terminal.providerName" />
              <InfoRow label="Status">
                <Tag :value="terminal.status" :severity="terminal.status === 'ACTIVE' ? 'success' : 'danger'" />
              </InfoRow>
              <InfoRow label="Terminal ID" :value="terminal.id" mono />
              <InfoRow label="Created"  :value="fmtDate(terminal.createdAt)" />
              <InfoRow label="Updated"  :value="fmtDate(terminal.updatedAt)" />
            </div>
          </div>
        </TabPanel>

        <!-- ── Connectors ── -->
        <TabPanel value="1">
          <div class="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <DataTable :value="connectors" :loading="loadingConnectors"
                       row-hover class="cursor-pointer"
                       @row-click="e => openConnectorDetail(e.data)">
              <Column field="name" header="Name" />
              <Column field="shopName" header="Shop" style="min-width:130px">
                <template #body="{ data }">
                  <button class="text-xs text-blue-500 hover:text-blue-700 hover:underline transition-colors"
                          @click.stop="router.push(`/shops/${data.shopId}`)">
                    {{ data.shopName }}
                  </button>
                </template>
              </Column>
              <Column field="paymentMethod" header="Method" style="width:110px">
                <template #body="{ data }"><Tag :value="data.paymentMethod || '—'" severity="info" /></template>
              </Column>
              <Column field="terminalCurrency" header="Curr." style="width:70px" />
              <Column field="priority" header="Pri." style="width:55px" />
              <Column field="weight" header="Wt." style="width:55px" />
              <Column header="DP Comm" style="width:100px">
                <template #body="{ data }">
                  <span class="text-xs">{{ data.dpMinCommission || 0 }} / {{ data.dpCommissionPercent || 0 }}%</span>
                </template>
              </Column>
              <Column header="Status" style="width:100px">
                <template #body="{ data }">
                  <Tag :value="data.status" :severity="data.status === 'ACTIVE' ? 'success' : 'danger'" />
                </template>
              </Column>
              <Column header="" style="width:50px">
                <template #body="{ data }">
                  <div class="flex items-center gap-1" @click.stop>
                    <Button :icon="data.status === 'ACTIVE' ? 'pi pi-ban' : 'pi pi-check'"
                            :severity="data.status === 'ACTIVE' ? 'danger' : 'success'"
                            text rounded size="small" @click="toggleConnectorStatus(data)" />
                  </div>
                </template>
              </Column>
              <template #empty><div class="text-center py-8 text-slate-400">No connectors linked to this terminal</div></template>
            </DataTable>
          </div>

          <!-- Connector detail dialog -->
          <Dialog v-model:visible="showConnectorDetail"
                  :header="activeConnector?.name ?? 'Connector'"
                  :modal="true" :style="{ width: '620px' }">
            <div v-if="activeConnector" class="pt-2 space-y-4">
              <div class="flex items-center justify-between">
                <div class="flex items-center gap-2 text-xs text-slate-400">
                  <button class="hover:text-blue-500 hover:underline transition-colors"
                          @click="router.push(`/shops/${activeConnector.shopId}`)">
                    {{ activeConnector.shopName }}
                  </button>
                </div>
                <div class="flex items-center gap-2">
                  <Tag :value="activeConnector.status" :severity="activeConnector.status === 'ACTIVE' ? 'success' : 'danger'" />
                  <Button :label="activeConnector.status === 'ACTIVE' ? 'Disable' : 'Enable'"
                          :severity="activeConnector.status === 'ACTIVE' ? 'danger' : 'success'"
                          size="small" outlined @click="toggleActiveConnectorStatus" />
                </div>
              </div>

              <div class="grid grid-cols-2 gap-3 text-sm bg-slate-50 rounded-xl p-4">
                <div><span class="text-slate-400 text-xs">Method</span><p class="font-medium">{{ activeConnector.paymentMethod || '—' }}</p></div>
                <div><span class="text-slate-400 text-xs">Currency</span><p class="font-medium font-mono">{{ activeConnector.terminalCurrency || '—' }}</p></div>
                <div><span class="text-slate-400 text-xs">Priority</span><p class="font-medium">{{ activeConnector.priority }}</p></div>
                <div><span class="text-slate-400 text-xs">Weight</span><p class="font-medium">{{ activeConnector.weight }}</p></div>
                <div><span class="text-slate-400 text-xs">DP Min / %</span><p class="font-medium font-mono">{{ activeConnector.dpMinCommission ?? 0 }} / {{ activeConnector.dpCommissionPercent ?? 0 }}%</p></div>
                <div><span class="text-slate-400 text-xs">WD Min / %</span><p class="font-medium font-mono">{{ activeConnector.wdMinCommission ?? 0 }} / {{ activeConnector.wdCommissionPercent ?? 0 }}%</p></div>
              </div>

              <div>
                <div class="flex items-center justify-between mb-2">
                  <p class="text-sm font-semibold text-slate-700">Routing Filters</p>
                  <Button v-if="!editingFilters" label="Edit" icon="pi pi-pencil"
                          text size="small" @click="startEditFilters" />
                </div>
                <div v-if="!editingFilters">
                  <div v-if="activeConnector.filters?.length" class="space-y-1.5">
                    <div v-for="f in activeConnector.filters" :key="f.id"
                         class="flex items-center justify-between px-3 py-2 bg-slate-50 rounded-lg text-xs">
                      <span class="font-medium text-slate-600 uppercase tracking-wide">{{ f.filterType.replace(/_/g, ' ') }}</span>
                      <code class="text-slate-700 bg-white px-2 py-0.5 rounded border border-slate-200">{{ f.filterValue }}</code>
                    </div>
                  </div>
                  <p v-else class="text-xs text-slate-400">No filters — connector accepts all traffic</p>
                </div>
                <div v-else class="space-y-2">
                  <div v-for="(f, i) in filterRows" :key="i" class="flex gap-2 items-start">
                    <Select v-model="f.filterType" :options="filterTypeOptions"
                            option-label="label" option-value="value" placeholder="Type" class="flex-1" />
                    <InputText v-model="f.filterValue" placeholder="Value" class="flex-1" />
                    <Button icon="pi pi-trash" severity="danger" text rounded size="small"
                            @click="filterRows.splice(i, 1)" />
                  </div>
                  <Button label="Add Filter" icon="pi pi-plus" text size="small"
                          @click="filterRows.push({ filterType: '', filterValue: '' })" />
                  <div class="flex gap-2 pt-1 border-t border-slate-100">
                    <Button label="Cancel" severity="secondary" text size="small"
                            @click="editingFilters = false" />
                    <Button label="Save Filters" size="small" :loading="savingFilters"
                            @click="saveFilters" />
                  </div>
                </div>
              </div>
            </div>
          </Dialog>
        </TabPanel>

        <!-- ── Credentials ── -->
        <TabPanel value="2">
          <div class="max-w-lg">
            <div v-if="terminal.credentials && Object.keys(terminal.credentials).length" class="bg-white rounded-xl border border-slate-200 p-5">
              <h3 class="font-semibold text-slate-700 mb-4">Credentials</h3>
              <div class="space-y-0">
                <div v-for="(val, key) in terminal.credentials" :key="key"
                     class="flex justify-between items-center py-1.5 border-b border-slate-100 last:border-0 gap-4">
                  <span class="text-xs text-slate-400 flex-shrink-0">{{ key }}</span>
                  <code class="text-xs font-mono text-slate-700 bg-slate-50 px-2 py-0.5 rounded truncate max-w-[320px]">{{ val }}</code>
                </div>
              </div>
            </div>
            <div v-else class="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-400 text-sm">
              <i class="pi pi-key text-3xl text-slate-200 block mb-2" />
              No credentials configured
            </div>
          </div>
        </TabPanel>

      </TabPanels>
    </Tabs>
  </div>

  <div v-else-if="loading" class="flex justify-center py-20">
    <i class="pi pi-spin pi-spinner text-3xl text-slate-400" />
  </div>
</template>

<script setup lang="ts">
import { ref, defineComponent, h, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from 'primevue/usetoast'
import { terminalApi } from '@/api/terminals'
import { connectorApi } from '@/api/connectors'
import type { TerminalResponse, ConnectorResponse } from '@/types'
import Tabs        from 'primevue/tabs'
import TabList     from 'primevue/tablist'
import Tab         from 'primevue/tab'
import TabPanels   from 'primevue/tabpanels'
import TabPanel    from 'primevue/tabpanel'
import Button      from 'primevue/button'
import Tag         from 'primevue/tag'
import DataTable   from 'primevue/datatable'
import Column      from 'primevue/column'
import Dialog      from 'primevue/dialog'
import Select      from 'primevue/select'
import InputText   from 'primevue/inputtext'
import ProviderLogo from '@/components/ProviderLogo.vue'

const route  = useRoute()
const router = useRouter()
const toast  = useToast()

const terminalId = route.params.id as string
const terminal   = ref<TerminalResponse | null>(null)
const loading    = ref(true)
const toggling   = ref(false)
const activeTab  = ref('0')

const connectors        = ref<ConnectorResponse[]>([])
const loadingConnectors = ref(false)

const showConnectorDetail = ref(false)
const activeConnector     = ref<ConnectorResponse | null>(null)
const editingFilters      = ref(false)
const savingFilters       = ref(false)
const filterRows          = ref<{ filterType: string; filterValue: string }[]>([])

const filterTypeOptions = [
  { label: 'Currency',        value: 'CURRENCY'        },
  { label: 'Payment Method',  value: 'PAYMENT_METHOD'  },
  { label: 'Payment Type',    value: 'PAYMENT_TYPE'    },
  { label: 'Country',         value: 'COUNTRY'         },
  { label: 'Amount Min',      value: 'AMOUNT_MIN'      },
  { label: 'Amount Max',      value: 'AMOUNT_MAX'      },
  { label: 'IP Version',      value: 'IP_VERSION'      },
  { label: 'IP Country',      value: 'IP_COUNTRY'      },
  { label: 'Email Whitelist', value: 'EMAIL_WHITELIST' },
  { label: 'Email Blacklist', value: 'EMAIL_BLACKLIST' },
  { label: 'Routing Group',   value: 'ROUTING_GROUP'   },
]

async function load() {
  loading.value = true
  try {
    const { data } = await terminalApi.getById(terminalId)
    terminal.value = data.data
  } finally { loading.value = false }
}

async function loadConnectors() {
  loadingConnectors.value = true
  try {
    const { data } = await connectorApi.list({ pspTerminalId: terminalId, size: 100 })
    connectors.value = data.data.content
  } finally { loadingConnectors.value = false }
}

async function toggleStatus() {
  if (!terminal.value) return
  toggling.value = true
  try {
    const next = terminal.value.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE'
    const { data } = await terminalApi.updateStatus(terminalId, next)
    terminal.value = data.data
    toast.add({ severity: 'success', summary: `Terminal ${next === 'ACTIVE' ? 'enabled' : 'disabled'}`, life: 2000 })
  } finally { toggling.value = false }
}

async function openConnectorDetail(c: ConnectorResponse) {
  const { data } = await connectorApi.getById(c.id)
  activeConnector.value = data.data
  editingFilters.value = false
  showConnectorDetail.value = true
}

function startEditFilters() {
  filterRows.value = (activeConnector.value?.filters ?? []).map(f => ({ filterType: f.filterType as string, filterValue: f.filterValue }))
  editingFilters.value = true
}

async function saveFilters() {
  if (!activeConnector.value) return
  savingFilters.value = true
  try {
    const { data } = await connectorApi.updateFilters(
      activeConnector.value.id,
      filterRows.value.filter(f => f.filterType && f.filterValue)
    )
    activeConnector.value = data.data
    editingFilters.value = false
    toast.add({ severity: 'success', summary: 'Filters saved', life: 2000 })
  } catch (e: any) {
    toast.add({ severity: 'error', summary: e?.response?.data?.message ?? 'Error', life: 4000 })
  } finally { savingFilters.value = false }
}

async function toggleActiveConnectorStatus() {
  if (!activeConnector.value) return
  const next = activeConnector.value.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE'
  await connectorApi.updateStatus(activeConnector.value.id, next)
  activeConnector.value.status = next as any
  const c = connectors.value.find(x => x.id === activeConnector.value!.id)
  if (c) c.status = next as any
}

async function toggleConnectorStatus(c: ConnectorResponse) {
  const next = c.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE'
  try { await connectorApi.updateStatus(c.id, next); c.status = next as any } catch {}
}

function fmtDate(iso?: string) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

watch(activeTab, tab => {
  if (tab === '1' && connectors.value.length === 0) loadConnectors()
})

onMounted(load)

const InfoRow = defineComponent({
  props: ['label', 'value', 'mono'],
  setup(props, { slots }) {
    return () => h('div', { class: 'flex justify-between items-center py-1.5 border-b border-slate-100 last:border-0 gap-2' }, [
      h('span', { class: 'text-xs text-slate-400 flex-shrink-0' }, props.label),
      slots.default
        ? h('div', {}, slots.default())
        : h('span', { class: `text-xs font-medium text-slate-700 text-right truncate max-w-[260px] ${props.mono ? 'font-mono' : ''}` }, props.value ?? '—')
    ])
  }
})
</script>
