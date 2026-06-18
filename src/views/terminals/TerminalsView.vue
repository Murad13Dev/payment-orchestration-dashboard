<template>
  <div class="flex flex-col h-full">

    <!-- ── Header ─────────────────────────────────────────────────────────── -->
    <PageHeader icon="pi-tablet" title="PSP Terminals"
                subtitle="Manage and configure PSP terminal connections and their connector settings">
      <Button icon="pi pi-refresh" text :loading="loading" @click="load(0)" />
      <Button label="Export" icon="pi pi-download" severity="secondary" outlined :disabled="!items.length" @click="exportCsv" />
      <Button label="New Terminal" icon="pi pi-plus" @click="openCreate" />
    </PageHeader>

    <!-- ── Stats row ──────────────────────────────────────────────────────── -->
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
      <StatCard icon="pi-tablet"       color="blue"   label="Total"    :value="total"        />
      <StatCard icon="pi-check-circle" color="emerald" label="Active"  :value="activeCount"  />
      <StatCard icon="pi-times-circle" color="red"    label="Disabled" :value="disabledCount" />
    </div>

    <!-- ── Filters ────────────────────────────────────────────────────────── -->
    <div class="filter-bar">
      <Select v-model="providerFilter" :options="providerOptions" option-label="label" option-value="value"
              placeholder="All Providers" show-clear class="w-44" @change="load(0)" />
      <Select v-model="statusFilter"
              :options="[{label:'Active',value:'ACTIVE'},{label:'Disabled',value:'DISABLED'}]"
              option-label="label" option-value="value"
              placeholder="All Statuses" show-clear class="w-40" @change="load(0)" />
      <IconField class="flex-1 min-w-[180px] max-w-xs">
        <InputIcon class="pi pi-search" />
        <InputText v-model="search" placeholder="Search by terminal name…"
                   class="w-full" @keyup.enter="load(0)" />
      </IconField>
      <Button icon="pi pi-search" label="Search" @click="load(0)" />
      <Button v-if="search || statusFilter || providerFilter" icon="pi pi-times"
              severity="secondary" text @click="search=''; statusFilter=''; providerFilter=''; load(0)" />
    </div>

    <!-- ── Split panel ────────────────────────────────────────────────────── -->
    <div class="flex flex-col lg:flex-row gap-4 flex-1 min-h-0">

      <!-- Left: table -->
      <div :class="['transition-all duration-300 min-h-0 overflow-hidden', selected ? 'lg:w-[56%]' : 'w-full']">
        <div class="table-card overflow-x-auto overflow-y-auto h-full">
          <DataTable :value="items" :loading="loading" :rows="pageSize" :total-records="total"
                     lazy paginator row-hover class="cursor-pointer"
                     :row-class="r => r.id === selected?.id ? '!bg-blue-50' : ''"
                     @page="e => load(e.page)" @row-click="e => selectRow(e.data)">

            <!-- Provider logo + Terminal name -->
            <Column header="Terminal" style="min-width:220px">
              <template #body="{ data }">
                <div class="flex items-center gap-3">
                  <ProviderLogo :brand="data.providerBrand" :name="data.providerBrand" size="md" />
                  <p class="text-sm font-semibold truncate" style="color:#f1f5f9">{{ data.name }}</p>
                </div>
              </template>
            </Column>

            <!-- Provider Brand -->
            <Column header="Provider Brand" style="min-width:130px">
              <template #body="{ data }">
                <div class="flex flex-col">
                  <span class="text-sm font-medium" style="color:#cbd5e1">{{ data.providerBrand }}</span>
                  <button class="text-xs hover:text-purple-400 transition-colors text-left" style="color:#94a3b8"
                          @click.stop="router.push(`/providers/${data.providerId}`)">
                    {{ data.providerName }}
                  </button>
                </div>
              </template>
            </Column>

            <!-- Terminal ID -->
            <Column header="Terminal ID" style="width:130px">
              <template #body="{ data }">
                <code class="text-xs font-mono" style="color:#94a3b8">
                  {{ data.id.substring(0,12) }}…
                </code>
              </template>
            </Column>

            <!-- Status -->
            <Column header="Status" style="width:100px">
              <template #body="{ data }">
                <Tag :value="data.status" :severity="data.status==='ACTIVE'?'success':'danger'" />
              </template>
            </Column>

            <!-- Created -->
            <Column header="Created" style="width:110px">
              <template #body="{ data }">
                <span class="text-xs" style="color:#94a3b8">{{ fmtDate(data.createdAt) }}</span>
              </template>
            </Column>

            <!-- Actions -->
            <Column header="" style="width:80px">
              <template #body="{ data }">
                <div class="flex items-center gap-1" @click.stop>
                  <Button :icon="data.status==='ACTIVE'?'pi pi-ban':'pi pi-check'"
                          :severity="data.status==='ACTIVE'?'danger':'success'"
                          text rounded size="small" @click="toggleStatus(data)" />
                  <i class="pi pi-angle-right" style="color:#64748b" />
                </div>
              </template>
            </Column>

            <template #empty>
              <EmptyState icon="pi-tablet" title="No terminals found"
                          message="Try a different filter, or create a new PSP terminal." />
            </template>
          </DataTable>
        </div>
      </div>

      <!-- Right: detail panel -->
      <Transition name="slide-right">
        <div v-if="selected" class="w-full lg:w-[44%] flex-shrink-0 overflow-auto">
          <div class="h-full flex flex-col" style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:14px">

            <!-- Panel header -->
            <div class="flex items-start justify-between p-4" style="border-bottom:1px solid rgba(255,255,255,0.07)">
              <div class="flex items-start gap-3">
                <ProviderLogo :brand="selected.providerName" size="md" />
                <div>
                  <div class="flex items-center gap-2 flex-wrap">
                    <h3 class="font-bold" style="color:#f1f5f9">{{ selected.name }}</h3>
                    <Tag :value="selected.status" :severity="selected.status==='ACTIVE'?'success':'danger'" />
                  </div>
                  <button class="text-xs text-purple-400 hover:text-purple-300 hover:underline mt-0.5 transition-colors"
                          @click="router.push(`/providers/${selected.providerId}`)">
                    {{ selected.providerName }}
                  </button>
                </div>
              </div>
              <Button icon="pi pi-times" text rounded size="small" @click="selected=null" />
            </div>

            <!-- Tabs -->
            <Tabs v-model:value="detailTab">
              <TabList class="px-4" style="border-bottom:1px solid rgba(255,255,255,0.07)">
                <Tab value="overview">Overview</Tab>
                <Tab value="connectors">Connectors</Tab>
              </TabList>

              <TabPanels class="p-4 flex-1 overflow-auto">

                <!-- Overview -->
                <TabPanel value="overview" class="space-y-3">
                  <div class="space-y-0 rounded-xl px-3 py-1" style="background:rgba(255,255,255,0.03)">
                    <InfoRow label="Name"           :value="selected.name" />
                    <InfoRow label="Provider Brand" :value="selected.providerBrand" />
                    <InfoRow label="Provider"       :value="selected.providerName" />
                    <InfoRow label="State">
                      <Tag :value="selected.status" :severity="selected.status==='ACTIVE'?'success':'danger'" />
                    </InfoRow>
                    <InfoRow label="Created"        :value="fmtDate(selected.createdAt)" />
                  </div>
                  <div class="flex gap-2 pt-1">
                    <Button :label="selected.status==='ACTIVE'?'Disable':'Enable'"
                            :severity="selected.status==='ACTIVE'?'danger':'success'"
                            size="small" outlined class="flex-1"
                            @click="toggleStatus(selected); selected={...selected,status:selected.status==='ACTIVE'?'DISABLED':'ACTIVE'} as any" />
                    <Button label="View Detail" icon="pi pi-arrow-up-right" size="small"
                            severity="secondary" outlined class="flex-1"
                            @click="router.push(`/terminals/${selected.id}`)" />
                  </div>
                </TabPanel>

                <!-- Connectors -->
                <TabPanel value="connectors">
                  <div v-if="connLoading" class="py-6 text-center text-sm" style="color:#475569">Loading…</div>
                  <div v-else-if="!connectors.length" class="py-8 text-center text-sm" style="color:#475569">
                    <i class="pi pi-sitemap text-3xl block mb-2" style="color:#64748b"/>
                    No connectors linked
                  </div>
                  <div v-else class="space-y-2">
                    <div v-for="c in connectors" :key="c.id"
                         class="flex items-center justify-between p-3 rounded-xl cursor-pointer text-sm"
                         style="border:1px solid rgba(255,255,255,0.07);background:rgba(255,255,255,0.03)"
                         @click="router.push(`/connectors/${c.id}`)">
                      <div class="flex items-center gap-2">
                        <Tag :value="c.status" :severity="c.status==='ACTIVE'?'success':'danger'" />
                        <span class="font-medium" style="color:#cbd5e1">{{ c.name }}</span>
                      </div>
                      <div class="flex items-center gap-2 text-xs" style="color:#475569">
                        <span>Pri: {{ c.priority }}</span>
                        <i class="pi pi-angle-right" style="color:#64748b"/>
                      </div>
                    </div>
                  </div>
                </TabPanel>

              </TabPanels>
            </Tabs>
          </div>
        </div>
      </Transition>
    </div>

    <!-- Create dialog -->
    <Dialog v-model:visible="showCreate" header="Add PSP Terminal" :modal="true" :style="{width:'480px'}">
      <form class="pt-2 flex flex-col gap-4" @submit.prevent="handleCreate">
        <div class="flex flex-col gap-1.5">
          <label class="text-sm font-medium text-slate-700">Provider *</label>
          <Select v-model="createForm.providerId" :options="providers" option-label="name" option-value="id"
                  placeholder="Select provider" required />
        </div>
        <div class="flex flex-col gap-1.5">
          <label class="text-sm font-medium text-slate-700">Provider Brand *</label>
          <InputText v-model="createForm.providerBrand" placeholder="Stripe, Adyen, Visa…" required />
        </div>
        <div class="flex flex-col gap-1.5">
          <label class="text-sm font-medium text-slate-700">Terminal Name *</label>
          <InputText v-model="createForm.name" required />
        </div>
        <div class="flex flex-col gap-1.5">
          <label class="text-sm font-medium text-slate-700">State *</label>
          <Select v-model="createForm.status" :options="statusOpts" option-label="label" option-value="value" required />
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <Button label="Cancel" severity="secondary" text @click="showCreate=false" />
          <Button label="Add Terminal" type="submit" :loading="saving" />
        </div>
      </form>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, watch, defineComponent, h } from 'vue'
import { useRouter }   from 'vue-router'
import { useToast }    from 'primevue/usetoast'
import { terminalApi } from '@/api/terminals'
import { connectorApi } from '@/api/connectors'
import { providerApi }  from '@/api/providers'
import type { TerminalResponse, ConnectorResponse } from '@/types'
import DataTable    from 'primevue/datatable'
import Column       from 'primevue/column'
import Button       from 'primevue/button'
import InputText    from 'primevue/inputtext'
import IconField    from 'primevue/iconfield'
import InputIcon    from 'primevue/inputicon'
import Select       from 'primevue/select'
import Dialog       from 'primevue/dialog'
import Tag          from 'primevue/tag'
import Tabs         from 'primevue/tabs'
import TabList      from 'primevue/tablist'
import Tab          from 'primevue/tab'
import TabPanels    from 'primevue/tabpanels'
import TabPanel     from 'primevue/tabpanel'
import ProviderLogo from '@/components/ProviderLogo.vue'
import PageHeader from '@/components/ui/PageHeader.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import { exportToCsv } from '@/composables/useCsvExport'

const router = useRouter()
const toast  = useToast()

const items      = ref<TerminalResponse[]>([])
const allItems   = ref<TerminalResponse[]>([])
const total      = ref(0)
const loading    = ref(false)
const saving     = ref(false)
const showCreate = ref(false)
const selected   = ref<TerminalResponse | null>(null)
const detailTab  = ref('overview')
const page       = ref(0)
const pageSize   = ref(20)
const search     = ref('')
const statusFilter   = ref('')
const providerFilter = ref('')
const providers      = ref<any[]>([])
const connectors     = ref<ConnectorResponse[]>([])
const connLoading    = ref(false)

const providerOptions = computed(() => {
  const seen = new Map<string, string>()
  allItems.value.forEach(t => { if (t.providerId && !seen.has(t.providerId)) seen.set(t.providerId, t.providerName) })
  return [...seen.entries()].map(([id, name]) => ({ label: name, value: id }))
})

const activeCount   = computed(() => allItems.value.filter(t => t.status==='ACTIVE').length)
const disabledCount = computed(() => allItems.value.filter(t => t.status!=='ACTIVE').length)

const createForm = reactive({ providerId:'', providerBrand:'', name:'', status: 'ACTIVE' as 'ACTIVE'|'DISABLED' })
const statusOpts = [{ label:'Active', value:'ACTIVE' }, { label:'Disabled', value:'DISABLED' }]

async function load(p = page.value) {
  page.value = p; loading.value = true
  try {
    const params: any = {page:p, size:pageSize.value}
    if (search.value)        params.search     = search.value
    if (statusFilter.value)  params.status     = statusFilter.value
    if (providerFilter.value) params.providerId = providerFilter.value
    const {data} = await terminalApi.list(params)
    items.value = data.data.content
    total.value = data.data.totalElements
  } finally { loading.value = false }
}

async function loadAll() {
  try {
    const {data} = await terminalApi.list({page:0,size:500})
    allItems.value = data.data.content
  } catch { /* ignore */ }
}

function selectRow(item: TerminalResponse) {
  if (selected.value?.id === item.id) { selected.value=null; return }
  selected.value = item
  detailTab.value = 'overview'
  loadConnectors(item.id)
}

async function loadConnectors(terminalId: string) {
  connLoading.value = true
  try {
    const {data} = await connectorApi.list({pspTerminalId:terminalId, size:50})
    connectors.value = data.data.content
  } finally { connLoading.value = false }
}

async function toggleStatus(item: TerminalResponse) {
  const next = item.status==='ACTIVE'?'DISABLED':'ACTIVE'
  try {
    await terminalApi.updateStatus(item.id, next)
    item.status = next as any
  } catch { /* ignore */ }
}

function exportCsv() {
  exportToCsv('psp-terminals', items.value, [
    { key: 'name', label: 'Name' }, { key: 'providerName', label: 'Provider' },
    { key: 'providerBrand', label: 'Brand' }, { key: 'status', label: 'Status' }, { key: 'createdAt', label: 'Created' },
  ])
}

async function openCreate() {
  if (!providers.value.length) {
    const {data} = await providerApi.list({size:100})
    providers.value = data.data.content
  }
  Object.assign(createForm, { providerId:'', providerBrand:'', name:'', status:'ACTIVE' })
  showCreate.value = true
}

async function handleCreate() {
  saving.value = true
  try {
    await terminalApi.create({ providerId: createForm.providerId, providerBrand: createForm.providerBrand, name: createForm.name, status: createForm.status })
    showCreate.value = false
    toast.add({severity:'success',summary:'Terminal Added',life:3000})
    load(0); loadAll()
  } catch (e:any) {
    const d = e?.response?.data
    const detail = d?.data ? Object.entries(d.data).map(([k,v])=>`${k}: ${v}`).join(', ') : undefined
    toast.add({severity:'error', summary: d?.message ?? 'Error', detail, life: 6000})
  } finally { saving.value = false }
}

function fmtDate(iso?: string) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'})
}

onMounted(() => { load(); loadAll() })

const StatCard = defineComponent({
  props:['icon','color','label','value'],
  setup(props){
    const bg:Record<string,string> = {blue:'rgba(59,130,246,0.15)',emerald:'rgba(16,185,129,0.15)',red:'rgba(239,68,68,0.15)',indigo:'rgba(99,102,241,0.15)',slate:'rgba(100,116,139,0.1)',violet:'rgba(139,92,246,0.15)'}
    const ic:Record<string,string> = {blue:'text-blue-400',emerald:'text-emerald-400',red:'text-red-400',indigo:'text-indigo-400',slate:'text-slate-400',violet:'text-violet-400'}
    return ()=>h('div',{class:'rounded-xl px-4 py-3 flex items-center gap-3',style:'background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08)'},[
      h('div',{class:`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0`,style:`background:${bg[props.color]}`},[
        h('i',{class:`pi ${props.icon} text-sm ${ic[props.color]}`})
      ]),
      h('div',{},[
        h('p',{class:'text-xl font-black leading-tight',style:'color:#f1f5f9'},props.value),
        h('p',{class:'text-xs mt-0.5',style:'color:#475569'},props.label)
      ])
    ])
  }
})

const InfoRow = defineComponent({
  props:['label','value','mono'],
  setup(props,{slots}){
    return ()=>h('div',{class:'flex justify-between items-center py-1.5 last:border-0 gap-2',style:'border-bottom:1px solid rgba(255,255,255,0.06)'},[
      h('span',{class:'text-xs flex-shrink-0',style:'color:#475569'},props.label),
      slots.default
        ?h('div',{},slots.default())
        :h('span',{class:`text-xs font-medium text-right truncate max-w-[160px] ${props.mono?'font-mono':''}`,style:'color:#cbd5e1'},props.value??'—')
    ])
  }
})
</script>

<style scoped>
.slide-right-enter-active,.slide-right-leave-active{transition:all .2s ease}
.slide-right-enter-from,.slide-right-leave-to{opacity:0;transform:translateX(20px)}
</style>
