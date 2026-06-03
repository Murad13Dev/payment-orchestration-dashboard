<template>
  <div v-if="shop">
    <!-- Header -->
    <div class="flex items-center gap-4 mb-6">
      <Button icon="pi pi-arrow-left" text rounded @click="router.push('/shops')" />
      <div class="flex-1">
        <div class="flex items-center gap-3">
          <h1 class="text-2xl font-bold text-slate-800">{{ shop.name }}</h1>
          <Tag :value="shop.status" :severity="shop.status === 'ACTIVE' ? 'success' : 'danger'" />
        </div>
        <p class="text-slate-500 text-sm mt-0.5">{{ shop.merchantName }}</p>
      </div>
    </div>

    <!-- Tabs -->
    <Tabs v-model:value="activeTab">
      <TabList>
        <Tab value="0">Basic Info</Tab>
        <Tab value="1">Processing</Tab>
        <Tab value="2">Checkout</Tab>
        <Tab value="3">Connectors</Tab>
        <Tab value="4">Checkout Options</Tab>
        <Tab value="5">API Keys</Tab>
      </TabList>

      <!-- ── Basic Info ─────────────────────────────────────────────────────── -->
      <TabPanels>
        <TabPanel value="0">
          <div class="grid grid-cols-2 gap-6 max-w-2xl">
            <div class="col-span-2 bg-white rounded-xl border border-slate-200 p-5">
              <h3 class="font-semibold text-slate-700 mb-4">Shop Information</h3>
              <form class="space-y-4" @submit.prevent="saveShop">
                <div class="flex flex-col gap-1.5">
                  <label class="text-sm font-medium text-slate-700">Name</label>
                  <InputText v-model="editForm.name" />
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-sm font-medium text-slate-700">Description</label>
                  <InputText v-model="editForm.description" />
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-sm font-medium text-slate-700">URL</label>
                  <InputText v-model="editForm.url" />
                </div>
                <Button label="Save Changes" type="submit" :loading="savingShop" size="small" />
              </form>
            </div>

            <div class="col-span-2 bg-white rounded-xl border border-slate-200 p-5">
              <h3 class="font-semibold text-slate-700 mb-2">Signing Key</h3>
              <p class="text-sm text-slate-500 mb-4">Used to verify webhook callbacks from the payment system.</p>
              <div class="flex items-center gap-3">
                <code class="flex-1 bg-slate-100 px-3 py-2 rounded-lg text-sm font-mono">{{ shop.signingKeyMasked }}</code>
                <Button label="Regenerate" icon="pi pi-refresh" severity="danger" outlined size="small"
                        :loading="regenerating" @click="regenerateKey" />
              </div>
            </div>
          </div>
        </TabPanel>

        <!-- ── Processing Settings ───────────────────────────────────────────── -->
        <TabPanel value="1">
          <div class="max-w-2xl bg-white rounded-xl border border-slate-200 p-5" v-if="processing">
            <h3 class="font-semibold text-slate-700 mb-4">Processing Settings</h3>
            <form class="space-y-4" @submit.prevent="saveProcessing">
              <div class="grid grid-cols-2 gap-4">
                <div class="flex flex-col gap-1.5">
                  <label class="text-sm font-medium text-slate-700">Default Currency</label>
                  <InputText v-model="processing.defaultCurrency" maxlength="3" />
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-sm font-medium text-slate-700">Capture Mode</label>
                  <Select v-model="processing.captureMode" :options="captureModes" option-label="label" option-value="value" />
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-sm font-medium text-slate-700">Min Amount</label>
                  <InputNumber v-model="processing.minAmount" mode="decimal" :min-fraction-digits="2" />
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-sm font-medium text-slate-700">Max Amount</label>
                  <InputNumber v-model="processing.maxAmount" mode="decimal" :min-fraction-digits="2" />
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-sm font-medium text-slate-700">Retry Attempts</label>
                  <InputNumber v-model="processing.retryAttempts" :min="1" :max="10" />
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-sm font-medium text-slate-700">Descriptor</label>
                  <InputText v-model="processing.descriptor" placeholder="My Shop" />
                </div>
              </div>
              <div class="flex gap-6">
                <label class="flex items-center gap-2 text-sm">
                  <ToggleSwitch v-model="processing.threeDsEnabled" />
                  3D Secure
                </label>
                <label class="flex items-center gap-2 text-sm">
                  <ToggleSwitch v-model="processing.retryEnabled" />
                  Retry on failure
                </label>
              </div>
              <Button label="Save Processing Settings" type="submit" :loading="savingProcessing" size="small" />
            </form>
          </div>
        </TabPanel>

        <!-- ── Checkout Settings ─────────────────────────────────────────────── -->
        <TabPanel value="2">
          <div class="max-w-2xl bg-white rounded-xl border border-slate-200 p-5" v-if="checkout">
            <h3 class="font-semibold text-slate-700 mb-4">Checkout Settings</h3>
            <form class="space-y-4" @submit.prevent="saveCheckout">
              <div class="grid grid-cols-2 gap-4">
                <div class="flex flex-col gap-1.5">
                  <label class="text-sm font-medium text-slate-700">Default Language</label>
                  <InputText v-model="checkout.defaultLanguage" maxlength="2" />
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-sm font-medium text-slate-700">Theme Color</label>
                  <InputText v-model="checkout.themeColor" placeholder="#4A90E2" />
                </div>
                <div class="col-span-2 flex flex-col gap-1.5">
                  <label class="text-sm font-medium text-slate-700">Success URL</label>
                  <InputText v-model="checkout.successUrl" placeholder="https://..." />
                </div>
                <div class="col-span-2 flex flex-col gap-1.5">
                  <label class="text-sm font-medium text-slate-700">Cancel URL</label>
                  <InputText v-model="checkout.cancelUrl" placeholder="https://..." />
                </div>
                <div class="col-span-2 flex flex-col gap-1.5">
                  <label class="text-sm font-medium text-slate-700">Webhook URL</label>
                  <InputText v-model="checkout.webhookUrl" placeholder="https://..." />
                </div>
              </div>
              <Button label="Save Checkout Settings" type="submit" :loading="savingCheckout" size="small" />
            </form>
          </div>
        </TabPanel>

        <!-- ── Connectors ────────────────────────────────────────────────────── -->
        <TabPanel value="3">
          <div class="flex justify-between items-center mb-4">
            <h3 class="font-semibold text-slate-700">Connectors</h3>
            <Button label="Add Connector" icon="pi pi-plus" size="small" @click="openAddConnector" />
          </div>
          <div class="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <DataTable :value="connectors" :loading="loadingConnectors">
              <Column field="name" header="Name" />
              <Column field="pspTerminalName" header="Terminal" />
              <Column field="priority" header="Priority" style="width: 80px" />
              <Column field="weight" header="Weight" style="width: 80px" />
              <Column header="Filters" style="width: 80px">
                <template #body="{ data }">
                  <Tag :value="`${data.filters?.length ?? 0}`" severity="info" />
                </template>
              </Column>
              <Column header="Status" style="width: 110px">
                <template #body="{ data }">
                  <Tag :value="data.status" :severity="data.status === 'ACTIVE' ? 'success' : 'danger'" />
                </template>
              </Column>
              <Column header="Actions" style="width: 80px">
                <template #body="{ data }">
                  <Button :icon="data.status === 'ACTIVE' ? 'pi pi-ban' : 'pi pi-check'"
                          :severity="data.status === 'ACTIVE' ? 'danger' : 'success'"
                          text rounded size="small" @click="toggleConnectorStatus(data)" />
                </template>
              </Column>
              <template #empty><div class="text-center py-10 text-slate-400">No connectors</div></template>
            </DataTable>
          </div>

          <Dialog v-model:visible="showAddConnector" header="Add Connector" :modal="true" :style="{ width: '440px' }">
            <form class="space-y-4 pt-2" @submit.prevent="handleAddConnector">
              <div class="flex flex-col gap-1.5">
                <label class="text-sm font-medium text-slate-700">Terminal ID *</label>
                <InputText v-model="connectorForm.pspTerminalId" required />
              </div>
              <div class="flex flex-col gap-1.5">
                <label class="text-sm font-medium text-slate-700">Name *</label>
                <InputText v-model="connectorForm.name" required />
              </div>
              <div class="grid grid-cols-2 gap-4">
                <div class="flex flex-col gap-1.5">
                  <label class="text-sm font-medium text-slate-700">Priority</label>
                  <InputNumber v-model="connectorForm.priority" :min="1" :max="100" />
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-sm font-medium text-slate-700">Weight</label>
                  <InputNumber v-model="connectorForm.weight" :min="1" :max="1000" />
                </div>
              </div>
              <div class="flex justify-end gap-2 pt-2">
                <Button label="Cancel" severity="secondary" text @click="showAddConnector = false" />
                <Button label="Add" type="submit" :loading="savingConnector" />
              </div>
            </form>
          </Dialog>
        </TabPanel>

        <!-- ── Checkout Options ──────────────────────────────────────────────── -->
        <TabPanel value="4">
          <div class="flex justify-between items-center mb-4">
            <h3 class="font-semibold text-slate-700">Checkout Options</h3>
            <Button label="Add Option" icon="pi pi-plus" size="small" @click="openAddCheckoutOption" />
          </div>
          <div class="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <DataTable :value="checkoutOptions" :loading="loadingOptions">
              <Column field="name" header="Name" />
              <Column field="paymentMethod" header="Method" style="width: 130px">
                <template #body="{ data }"><Tag :value="data.paymentMethod" severity="info" /></template>
              </Column>
              <Column field="sortOrder" header="Sort" style="width: 60px" />
              <Column header="Status" style="width: 110px">
                <template #body="{ data }">
                  <Tag :value="data.status" :severity="data.status === 'ACTIVE' ? 'success' : 'danger'" />
                </template>
              </Column>
              <Column header="Actions" style="width: 80px">
                <template #body="{ data }">
                  <Button :icon="data.status === 'ACTIVE' ? 'pi pi-ban' : 'pi pi-check'"
                          :severity="data.status === 'ACTIVE' ? 'danger' : 'success'"
                          text rounded size="small" @click="toggleOptionStatus(data)" />
                </template>
              </Column>
              <template #empty><div class="text-center py-10 text-slate-400">No checkout options</div></template>
            </DataTable>
          </div>

          <Dialog v-model:visible="showAddOption" header="Add Checkout Option" :modal="true" :style="{ width: '440px' }">
            <form class="space-y-4 pt-2" @submit.prevent="handleAddOption">
              <div class="flex flex-col gap-1.5">
                <label class="text-sm font-medium text-slate-700">Name *</label>
                <InputText v-model="optionForm.name" required />
              </div>
              <div class="flex flex-col gap-1.5">
                <label class="text-sm font-medium text-slate-700">Payment Method *</label>
                <Select v-model="optionForm.paymentMethod" :options="paymentMethodOptions"
                        option-label="label" option-value="value" required />
              </div>
              <div class="flex justify-end gap-2 pt-2">
                <Button label="Cancel" severity="secondary" text @click="showAddOption = false" />
                <Button label="Add" type="submit" :loading="savingOption" />
              </div>
            </form>
          </Dialog>
        </TabPanel>

        <!-- ── API Keys ──────────────────────────────────────────────────────── -->
        <TabPanel value="5">
          <div class="flex justify-between items-center mb-4">
            <h3 class="font-semibold text-slate-700">API Keys</h3>
            <Button label="Create Key" icon="pi pi-plus" size="small" @click="openCreateKey" />
          </div>
          <div class="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <DataTable :value="apiKeys" :loading="loadingKeys">
              <Column field="name" header="Name" />
              <Column header="Key" style="width: 220px">
                <template #body="{ data }">
                  <code class="text-xs bg-slate-100 px-2 py-0.5 rounded font-mono">{{ data.keyMasked }}</code>
                </template>
              </Column>
              <Column header="Last used" style="width: 140px">
                <template #body="{ data }">{{ data.lastUsedAt ? formatDate(data.lastUsedAt) : '—' }}</template>
              </Column>
              <Column header="Status" style="width: 110px">
                <template #body="{ data }">
                  <Tag :value="data.status" :severity="data.status === 'ACTIVE' ? 'success' : 'danger'" />
                </template>
              </Column>
              <Column header="Actions" style="width: 80px">
                <template #body="{ data }">
                  <Button :icon="data.status === 'ACTIVE' ? 'pi pi-ban' : 'pi pi-check'"
                          :severity="data.status === 'ACTIVE' ? 'danger' : 'success'"
                          text rounded size="small" @click="toggleKeyStatus(data)" />
                </template>
              </Column>
              <template #empty><div class="text-center py-10 text-slate-400">No API keys</div></template>
            </DataTable>
          </div>

          <Dialog v-model:visible="showCreateKey" header="Create API Key" :modal="true" :style="{ width: '400px' }">
            <form class="space-y-4 pt-2" @submit.prevent="handleCreateKey">
              <div class="flex flex-col gap-1.5">
                <label class="text-sm font-medium text-slate-700">Key Name *</label>
                <InputText v-model="keyForm.name" placeholder="Production Key" required />
              </div>
              <div class="flex justify-end gap-2 pt-2">
                <Button label="Cancel" severity="secondary" text @click="showCreateKey = false" />
                <Button label="Create" type="submit" :loading="savingKey" />
              </div>
            </form>
          </Dialog>

          <!-- Show new key once -->
          <Dialog v-model:visible="showNewKeyDialog" header="New API Key Created" :modal="true" :style="{ width: '500px' }">
            <Message severity="warn" :closable="false" class="mb-4">
              This key will not be shown again. Copy and store it securely.
            </Message>
            <div class="bg-slate-900 rounded-lg p-4 font-mono text-sm text-green-400 break-all">
              {{ newApiKey }}
            </div>
            <template #footer>
              <Button label="I copied the key" @click="showNewKeyDialog = false" />
            </template>
          </Dialog>
        </TabPanel>
      </TabPanels>
    </Tabs>
  </div>

  <div v-else-if="loadingShop" class="flex justify-center py-20">
    <i class="pi pi-spin pi-spinner text-3xl text-slate-400" />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from 'primevue/usetoast'
import { shopApi } from '@/api/shops'
import { connectorApi } from '@/api/connectors'
import { checkoutOptionApi } from '@/api/checkoutOptions'
import { apiKeyApi } from '@/api/apiKeys'
import type { ShopResponse, ProcessingSettingsResponse, CheckoutSettingsResponse, ConnectorResponse, CheckoutOptionResponse, ApiKeyResponse } from '@/types'
import Tabs from 'primevue/tabs'
import TabList from 'primevue/tablist'
import Tab from 'primevue/tab'
import TabPanels from 'primevue/tabpanels'
import TabPanel from 'primevue/tabpanel'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import InputNumber from 'primevue/inputnumber'
import ToggleSwitch from 'primevue/toggleswitch'
import Select from 'primevue/select'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import Tag from 'primevue/tag'
import Dialog from 'primevue/dialog'
import Message from 'primevue/message'

const route  = useRoute()
const router = useRouter()
const toast  = useToast()
const shopId = route.params.id as string

// ── Shop ──────────────────────────────────────────────────────────────────────
const shop        = ref<ShopResponse | null>(null)
const loadingShop = ref(true)
const savingShop  = ref(false)
const regenerating= ref(false)
const editForm    = reactive({ name: '', description: '', url: '' })

const activeTab = ref('0')

// ── Processing ────────────────────────────────────────────────────────────────
const processing      = ref<ProcessingSettingsResponse | null>(null)
const savingProcessing= ref(false)
const captureModes    = [{ label: 'Auto', value: 'AUTO' }, { label: 'Manual', value: 'MANUAL' }]

// ── Checkout ──────────────────────────────────────────────────────────────────
const checkout       = ref<CheckoutSettingsResponse | null>(null)
const savingCheckout = ref(false)

// ── Connectors ────────────────────────────────────────────────────────────────
const connectors        = ref<ConnectorResponse[]>([])
const loadingConnectors = ref(false)
const showAddConnector  = ref(false)
const savingConnector   = ref(false)
const connectorForm     = reactive({ pspTerminalId: '', name: '', priority: 1, weight: 100 })

// ── Checkout Options ──────────────────────────────────────────────────────────
const checkoutOptions = ref<CheckoutOptionResponse[]>([])
const loadingOptions  = ref(false)
const showAddOption   = ref(false)
const savingOption    = ref(false)
const optionForm      = reactive({ name: '', paymentMethod: '' as any })
const paymentMethodOptions = [
  { label: 'Card',          value: 'CARD'          },
  { label: 'Bank Transfer', value: 'BANK_TRANSFER' },
  { label: 'Wallet',        value: 'WALLET'        },
  { label: 'BNPL',          value: 'BNPL'          },
  { label: 'Crypto',        value: 'CRYPTO'        }
]

// ── API Keys ──────────────────────────────────────────────────────────────────
const apiKeys           = ref<ApiKeyResponse[]>([])
const loadingKeys       = ref(false)
const showCreateKey     = ref(false)
const savingKey         = ref(false)
const showNewKeyDialog  = ref(false)
const newApiKey         = ref('')
const keyForm           = reactive({ name: '' })

// ── Loaders ───────────────────────────────────────────────────────────────────
async function loadShop() {
  loadingShop.value = true
  try {
    const { data } = await shopApi.getById(shopId)
    shop.value = data.data
    editForm.name        = data.data.name
    editForm.description = data.data.description ?? ''
    editForm.url         = data.data.url ?? ''
  } finally { loadingShop.value = false }
}

async function loadProcessing() {
  const { data } = await shopApi.getProcessingSettings(shopId)
  processing.value = data.data
}

async function loadCheckout() {
  const { data } = await shopApi.getCheckoutSettings(shopId)
  checkout.value = data.data
}

async function loadConnectors() {
  loadingConnectors.value = true
  try {
    const { data } = await connectorApi.list({ shopId, size: 100 })
    connectors.value = data.data.content
  } finally { loadingConnectors.value = false }
}

async function loadCheckoutOptions() {
  loadingOptions.value = true
  try {
    const { data } = await checkoutOptionApi.list({ shopId, size: 100 })
    checkoutOptions.value = data.data.content
  } finally { loadingOptions.value = false }
}

async function loadApiKeys() {
  loadingKeys.value = true
  try {
    const { data } = await apiKeyApi.list({ shopId, size: 100 })
    apiKeys.value = data.data.content
  } finally { loadingKeys.value = false }
}

// ── Actions ───────────────────────────────────────────────────────────────────
async function saveShop() {
  savingShop.value = true
  try {
    const { data } = await shopApi.update(shopId, editForm)
    shop.value = data.data
    toast.add({ severity: 'success', summary: 'Saved', life: 2000 })
  } finally { savingShop.value = false }
}

async function regenerateKey() {
  regenerating.value = true
  try {
    const { data } = await shopApi.regenerateSigningKey(shopId)
    shop.value = data.data
    toast.add({ severity: 'warn', summary: 'New signing key: ' + data.data.signingKeyPlaintext, life: 10000 })
  } finally { regenerating.value = false }
}

async function saveProcessing() {
  savingProcessing.value = true
  try {
    const { data } = await shopApi.updateProcessingSettings(shopId, processing.value!)
    processing.value = data.data
    toast.add({ severity: 'success', summary: 'Processing settings saved', life: 2000 })
  } finally { savingProcessing.value = false }
}

async function saveCheckout() {
  savingCheckout.value = true
  try {
    const { data } = await shopApi.updateCheckoutSettings(shopId, checkout.value!)
    checkout.value = data.data
    toast.add({ severity: 'success', summary: 'Checkout settings saved', life: 2000 })
  } finally { savingCheckout.value = false }
}

function openAddConnector() {
  Object.assign(connectorForm, { pspTerminalId: '', name: '', priority: 1, weight: 100 })
  showAddConnector.value = true
}

async function handleAddConnector() {
  savingConnector.value = true
  try {
    await connectorApi.create({ shopId, ...connectorForm })
    showAddConnector.value = false
    toast.add({ severity: 'success', summary: 'Connector added', life: 2000 })
    loadConnectors()
  } finally { savingConnector.value = false }
}

async function toggleConnectorStatus(c: ConnectorResponse) {
  const next = c.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE'
  await connectorApi.updateStatus(c.id, next)
  c.status = next
}

function openAddCheckoutOption() {
  Object.assign(optionForm, { name: '', paymentMethod: '' })
  showAddOption.value = true
}

async function handleAddOption() {
  savingOption.value = true
  try {
    await checkoutOptionApi.create({ shopId, name: optionForm.name, paymentMethod: optionForm.paymentMethod })
    showAddOption.value = false
    toast.add({ severity: 'success', summary: 'Option added', life: 2000 })
    loadCheckoutOptions()
  } finally { savingOption.value = false }
}

async function toggleOptionStatus(o: CheckoutOptionResponse) {
  const next = o.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE'
  await checkoutOptionApi.updateStatus(o.id, next)
  o.status = next
}

function openCreateKey() {
  keyForm.name = ''
  showCreateKey.value = true
}

async function handleCreateKey() {
  savingKey.value = true
  try {
    const { data } = await apiKeyApi.create({ shopId, name: keyForm.name })
    showCreateKey.value = false
    if (data.data.secretKeyPlaintext) {
      newApiKey.value = data.data.secretKeyPlaintext
      showNewKeyDialog.value = true
    }
    toast.add({ severity: 'success', summary: 'API key created', life: 2000 })
    loadApiKeys()
  } finally { savingKey.value = false }
}

async function toggleKeyStatus(k: ApiKeyResponse) {
  const next = k.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE'
  await apiKeyApi.updateStatus(k.id, next)
  k.status = next
}

function formatDate(d: string) { return new Date(d).toLocaleDateString() }

// ── Lazy load tab data ────────────────────────────────────────────────────────
watch(activeTab, tab => {
  if (tab === '1' && !processing.value) loadProcessing()
  if (tab === '2' && !checkout.value) loadCheckout()
  if (tab === '3' && connectors.value.length === 0) loadConnectors()
  if (tab === '4' && checkoutOptions.value.length === 0) loadCheckoutOptions()
  if (tab === '5' && apiKeys.value.length === 0) loadApiKeys()
})

onMounted(loadShop)
</script>
