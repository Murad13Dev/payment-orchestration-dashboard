<template>
  <div class="flex flex-col h-full">

    <!-- ── Header ───────────────────────────────────────────────────────── -->
    <div class="flex items-center justify-between mb-4">
      <div>
        <h1 class="text-2xl font-bold text-slate-800">Merchants & Providers</h1>
        <p class="text-slate-400 text-sm mt-0.5">Manage all merchants and their connector providers</p>
      </div>
      <Button :label="typeFilter==='MERCHANT' ? '+ New Merchant' : '+ New Provider'"
              icon="pi pi-plus" @click="openCreate" />
    </div>

    <!-- ── Stats row ──────────────────────────────────────────────────────── -->
    <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
      <StatCard :label="'View all merchants'" :value="merchantCount"
                :sub="merchantCount + ' total'" icon="pi-building" color="blue" />
      <StatCard :label="'View all providers'" :value="providerCount"
                :sub="providerCount + ' total'" icon="pi-server" color="purple" />
      <StatCard :label="'Active merchants'" :value="activeMerchantCount"
                :sub="merchantCount > 0 ? Math.round(activeMerchantCount/merchantCount*100)+'% active' : '—'"
                icon="pi-check-circle" color="emerald" />
      <StatCard :label="'Active Providers'" :value="activeProviderCount"
                :sub="providerCount > 0 ? Math.round(activeProviderCount/providerCount*100)+'% live' : '—'"
                icon="pi-check-circle" color="violet" />
    </div>

    <!-- ── Tabs + Filters ────────────────────────────────────────────────── -->
    <div class="flex flex-wrap items-center gap-2 mb-4">
      <!-- Merchant / Provider tabs -->
      <div class="flex bg-slate-100 rounded-xl p-1 gap-0.5 flex-shrink-0">
        <button v-for="t in typeOptions" :key="t.value"
                :class="['flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-sm font-semibold transition-all',
                  typeFilter===t.value ? 'bg-white shadow-sm text-slate-800' : 'text-slate-500 hover:text-slate-700']"
                @click="typeFilter=t.value; selected=null; load(0)">
          <i :class="['pi text-xs', t.icon, typeFilter===t.value ? t.activeColor : 'text-slate-400']"/>
          {{ t.label }}
        </button>
      </div>

      <IconField class="flex-1 min-w-[180px] max-w-xs">
        <InputIcon class="pi pi-search" />
        <InputText v-model="search" placeholder="Search by name…"
                   class="w-full" @keyup.enter="load(0)" />
      </IconField>

      <Select v-model="statusFilter" :options="statusOptions"
              option-label="label" option-value="value"
              placeholder="All Statuses" show-clear class="w-40" @change="load(0)" />

      <Button v-if="search || statusFilter" icon="pi pi-times" severity="secondary" text
              @click="search=''; statusFilter=''; load(0)" />
    </div>

    <!-- ── Split panel ────────────────────────────────────────────────────── -->
    <div class="flex gap-4 flex-1 min-h-0">

      <!-- Left: table -->
      <div :class="['transition-all duration-300 overflow-auto', selected ? 'w-[55%]' : 'w-full']">
        <div class="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <DataTable :value="items" :loading="loading" :rows="pageSize" :total-records="total"
                     lazy paginator row-hover class="cursor-pointer"
                     :row-class="r => r.id === selected?.id ? '!bg-blue-50' : ''"
                     @page="e => load(e.page)" @row-click="e => selectRow(e.data)">

            <!-- Logo + Name -->
            <Column :header="typeFilter==='MERCHANT' ? 'Merchant' : 'Provider'" style="min-width:200px">
              <template #body="{ data }">
                <div class="flex items-center gap-2.5">
                  <ProviderLogo :brand="data.providerBrand ?? data.name" :name="data.name" size="sm" />
                  <div class="min-w-0">
                    <p class="text-sm font-semibold text-slate-800 truncate">{{ data.name }}</p>
                    <p class="text-[11px] text-slate-400 truncate">{{ data.registryName }}</p>
                  </div>
                </div>
              </template>
            </Column>

            <!-- Country with flag -->
            <Column header="Country" style="width:160px">
              <template #body="{ data }">
                <div v-if="data.country" class="flex items-center gap-1.5">
                  <FlagImg :code="data.country" size="sm" />
                  <span class="text-xs text-slate-600 font-medium">{{ countryName(data.country) }}</span>
                </div>
                <span v-else class="text-slate-300 text-xs">—</span>
              </template>
            </Column>

            <!-- Currency with flag -->
            <Column header="Currency" style="width:100px">
              <template #body="{ data }">
                <div v-if="data.baseCurrency" class="flex items-center gap-1.5">
                  <FlagImg :code="CURRENCY_FLAGS[data.baseCurrency]" size="sm" />
                  <span class="text-xs font-bold text-slate-700 font-mono">{{ data.baseCurrency }}</span>
                </div>
                <span v-else class="text-slate-300 text-xs">—</span>
              </template>
            </Column>

            <!-- Provider type -->
            <Column v-if="typeFilter==='PROVIDER'" header="Type" style="width:100px">
              <template #body="{ data }">
                <Tag :value="data.providerType" severity="secondary" />
              </template>
            </Column>

            <!-- Created -->
            <Column header="Created" style="width:120px">
              <template #body="{ data }">
                <span class="text-xs text-slate-400">{{ fmtDate(data.createdAt) }}</span>
              </template>
            </Column>

            <!-- Status -->
            <Column header="Status" style="width:100px">
              <template #body="{ data }">
                <Tag :value="data.status" :severity="statusSev(data.status)" />
              </template>
            </Column>

            <!-- Arrow -->
            <Column header="" style="width:40px">
              <template #body>
                <i class="pi pi-angle-right text-slate-300" />
              </template>
            </Column>

            <template #empty>
              <div class="text-center py-12 text-slate-400">
                No {{ typeFilter==='MERCHANT' ? 'merchants' : 'providers' }} found
              </div>
            </template>
          </DataTable>
        </div>
      </div>

      <!-- Right: detail panel -->
      <Transition name="slide-right">
        <div v-if="selected" class="w-[45%] flex-shrink-0 overflow-auto">
          <div class="bg-white rounded-xl border border-slate-200 h-full">

            <!-- Panel header -->
            <div class="flex items-start justify-between p-4 border-b border-slate-100 sticky top-0 bg-white z-10">
              <div class="flex items-start gap-3 min-w-0">
                <ProviderLogo :brand="selected.providerBrand ?? selected.name" :name="selected.name" size="md" />
                <div class="min-w-0">
                  <div class="flex items-center gap-2 flex-wrap">
                    <h3 class="font-bold text-slate-800 text-base leading-tight truncate">{{ selected.name }}</h3>
                    <Tag :value="selected.status" :severity="statusSev(selected.status)" />
                  </div>
                  <p class="text-xs text-slate-400 mt-0.5">{{ selected.registryName }}</p>
                </div>
              </div>
              <div class="flex items-center gap-1 flex-shrink-0 ml-2">
                <Button icon="pi pi-pencil" text rounded size="small" v-tooltip="'Edit'" @click="openEdit(selected)" />
                <Button icon="pi pi-times" text rounded size="small" @click="selected=null" />
              </div>
            </div>

            <!-- Panel body -->
            <div class="p-4 space-y-5">

              <!-- Contact Information -->
              <Section title="Contact Information">
                <InfoRow label="Country">
                  <div v-if="selected.country" class="flex items-center gap-1.5">
                    <FlagImg :code="selected.country" size="sm" />
                    <span class="text-xs font-medium text-slate-700">{{ countryName(selected.country) }}</span>
                  </div>
                  <span v-else class="text-slate-400 text-xs">—</span>
                </InfoRow>
                <InfoRow label="Email"    :value="selected.businessEmail ?? selected.contactEmail ?? '—'" />
                <InfoRow label="Phone"    :value="selected.contactPhone ?? '—'" mono />
                <InfoRow label="Address"  :value="selected.registeredAddress ?? '—'" />
              </Section>

              <!-- General -->
              <Section title="General">
                <InfoRow label="Reg. Flow"   :value="selected.registrationFlow ?? '—'" />
                <InfoRow label="Reg. Date"   :value="selected.registrationDate ?? '—'" />
                <InfoRow label="Currency">
                  <div v-if="selected.baseCurrency" class="flex items-center gap-1.5">
                    <FlagImg :code="CURRENCY_FLAGS[selected.baseCurrency ?? '']" size="sm" />
                    <span class="text-xs font-bold text-slate-700 font-mono">{{ selected.baseCurrency }}</span>
                  </div>
                </InfoRow>
                <InfoRow v-if="typeFilter==='MERCHANT'" label="Website" :value="selected.websiteUrl ?? '—'" />
                <InfoRow v-if="typeFilter==='MERCHANT'" label="MCC"     :value="selected.mcc ?? '—'" mono />
                <InfoRow v-if="typeFilter==='PROVIDER'" label="Type"    :value="selected.providerType ?? '—'" />
                <InfoRow v-if="typeFilter==='PROVIDER'" label="Brand"   :value="selected.providerBrand ?? '—'" />
              </Section>

              <!-- Created -->
              <p class="text-[11px] text-slate-400">
                Created {{ fmtDate(selected.createdAt) }}
              </p>

              <!-- Go to detail -->
              <button
                :class="['w-full flex items-center justify-between p-3 rounded-xl border transition-all text-sm font-medium',
                          typeFilter==='MERCHANT'
                            ? 'border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100'
                            : 'border-purple-200 bg-purple-50 text-purple-700 hover:bg-purple-100']"
                @click="goToDetail">
                <span>View Full Detail →</span>
                <i class="pi pi-arrow-right text-xs" />
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </div>

    <!-- ── Create / Edit Dialog ──────────────────────────────────────────── -->
    <Dialog
      v-model:visible="showForm"
      :header="editItem ? `Edit ${editItem.entityType==='MERCHANT'?'Merchant':'Provider'}` : (typeFilter==='MERCHANT'?'New Merchant':'New Provider')"
      :modal="true" :style="{ width: '640px' }">
      <form class="pt-2" @submit.prevent="handleSubmit">
        <div v-if="!editItem" class="mb-5">
          <div class="flex gap-3">
            <button v-for="t in ['MERCHANT','PROVIDER']" :key="t" type="button"
                    :class="['flex-1 py-3 rounded-xl border-2 text-sm font-semibold transition-all',
                      form.entityType===t
                        ? (t==='MERCHANT'?'border-blue-600 bg-blue-50 text-blue-700':'border-purple-600 bg-purple-50 text-purple-700')
                        : 'border-slate-200 text-slate-400 hover:border-slate-300']"
                    @click="form.entityType=t as any">
              <i :class="['pi mr-2', t==='MERCHANT'?'pi-building':'pi-server']"/>
              {{ t==='MERCHANT'?'Merchant':'PSP Provider' }}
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
            <Select v-model="form.registrationFlow" :options="regFlowOpts" option-label="label" option-value="value" required />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Registry Name *</label>
            <InputText v-model="form.registryName" required />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Country (ISO 2)</label>
            <InputText v-model="form.country" maxlength="2" placeholder="US" />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Base Currency</label>
            <InputText v-model="form.baseCurrency" maxlength="3" placeholder="USD" />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Business Email</label>
            <InputText v-model="form.businessEmail" type="email" />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Registered Address</label>
            <InputText v-model="form.registeredAddress" />
          </div>

          <template v-if="form.entityType==='MERCHANT'">
            <div class="col-span-2 border-t border-slate-100 pt-2">
              <p class="text-xs font-semibold text-blue-600 uppercase tracking-wide mb-3">Merchant</p>
            </div>
            <div class="flex flex-col gap-1.5">
              <label class="text-sm font-medium text-slate-700">Website URL</label>
              <InputText v-model="form.websiteUrl" placeholder="https://…" />
            </div>
            <div class="flex flex-col gap-1.5">
              <label class="text-sm font-medium text-slate-700">MCC</label>
              <InputText v-model="form.mcc" maxlength="4" placeholder="5411" />
            </div>
          </template>

          <template v-if="form.entityType==='PROVIDER'">
            <div class="col-span-2 border-t border-slate-100 pt-2">
              <p class="text-xs font-semibold text-purple-600 uppercase tracking-wide mb-3">Provider</p>
            </div>
            <div class="flex flex-col gap-1.5">
              <label class="text-sm font-medium text-slate-700">Provider Type *</label>
              <Select v-model="form.providerType" :options="providerTypeOpts" option-label="label" option-value="value" />
            </div>
            <div class="flex flex-col gap-1.5">
              <label class="text-sm font-medium text-slate-700">Brand</label>
              <InputText v-model="form.providerBrand" placeholder="Stripe, Adyen…" />
            </div>
          </template>
        </div>
        <div class="flex justify-end gap-2 pt-4">
          <Button label="Cancel" severity="secondary" text @click="showForm=false" />
          <Button :label="editItem ? 'Save' : 'Create'" type="submit" :loading="saving" />
        </div>
      </form>
    </Dialog>

  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, defineComponent, h } from 'vue'
import { useRouter } from 'vue-router'
import { useToast }  from 'primevue/usetoast'
import { businessEntityApi } from '@/api/businessEntities'
import type { BusinessEntityResponse, EntityType } from '@/types'
import { countryName } from '@/composables/useBrand'
import FlagImg from '@/components/FlagImg.vue'
import DataTable    from 'primevue/datatable'
import Column       from 'primevue/column'
import Button       from 'primevue/button'
import InputText    from 'primevue/inputtext'
import IconField    from 'primevue/iconfield'
import InputIcon    from 'primevue/inputicon'
import Select       from 'primevue/select'
import Dialog       from 'primevue/dialog'
import Tag          from 'primevue/tag'
import ProviderLogo from '@/components/ProviderLogo.vue'

const CURRENCY_FLAGS: Record<string,string> = {
  USD:'us', EUR:'eu', GBP:'gb', AZN:'az', TRY:'tr',
  RUB:'ru', UAH:'ua', JPY:'jp', CNY:'cn', CAD:'ca',
  AUD:'au', CHF:'ch', SGD:'sg', AED:'ae', BRL:'br', INR:'in'
}

const router = useRouter()
const toast  = useToast()

const items      = ref<BusinessEntityResponse[]>([])
const allItems   = ref<BusinessEntityResponse[]>([]) // for stats
const total      = ref(0)
const loading    = ref(false)
const saving     = ref(false)
const showForm   = ref(false)
const editItem   = ref<BusinessEntityResponse | null>(null)
const selected   = ref<BusinessEntityResponse | null>(null)
const page       = ref(0)
const pageSize   = ref(20)
const search     = ref('')
const typeFilter = ref<EntityType>('MERCHANT')
const statusFilter = ref('')

// ── Stats computed from loaded data ──────────────────────────────────────────

const merchantCount       = computed(() => allItems.value.filter(i => i.entityType==='MERCHANT').length)
const providerCount       = computed(() => allItems.value.filter(i => i.entityType==='PROVIDER').length)
const activeMerchantCount = computed(() => allItems.value.filter(i => i.entityType==='MERCHANT' && i.status==='ACTIVE').length)
const activeProviderCount = computed(() => allItems.value.filter(i => i.entityType==='PROVIDER' && i.status==='ACTIVE').length)

// ── Options ───────────────────────────────────────────────────────────────────

const typeOptions = [
  { label:'Merchants',    value:'MERCHANT' as EntityType, icon:'pi-building', activeColor:'text-blue-600' },
  { label:'PSP Providers',value:'PROVIDER' as EntityType, icon:'pi-server',   activeColor:'text-purple-600' }
]
const statusOptions  = [
  {label:'Active',value:'ACTIVE'},{label:'Inactive',value:'INACTIVE'},{label:'Disabled',value:'DISABLED'}
]
const regFlowOpts = [
  {label:'Individual',value:'INDIVIDUAL'},{label:'Corporate',value:'CORPORATE'},
  {label:'Sole Proprietor',value:'SOLE_PROPRIETOR'},{label:'Partnership',value:'PARTNERSHIP'}
]
const providerTypeOpts = [
  {label:'Bank',value:'BANK'},{label:'PSP',value:'PSP'},{label:'Aggregator',value:'AGGREGATOR'},{label:'Wallet',value:'WALLET'}
]

const emptyForm = () => ({
  entityType:'MERCHANT' as EntityType,
  name:'', registrationFlow:'' as any, registryName:'',
  registrationDate:'', country:'', registeredAddress:'',
  businessEmail:'', baseCurrency:'USD',
  websiteUrl:'', mcc:'', providerType:'' as any, providerBrand:''
})
const form = reactive(emptyForm())

// ── Load ──────────────────────────────────────────────────────────────────────

async function load(p = page.value) {
  page.value = p; loading.value = true
  try {
    const { data } = await businessEntityApi.list({
      page:p, size:pageSize.value,
      entityType: typeFilter.value,
      status:     statusFilter.value || undefined,
      search:     search.value       || undefined
    })
    items.value = data.data.content
    total.value = data.data.totalElements
  } finally { loading.value = false }
}

async function loadAll() {
  try {
    const { data } = await businessEntityApi.list({ page:0, size:200 })
    allItems.value = data.data.content
  } catch { /* ignore */ }
}

function selectRow(item: BusinessEntityResponse) {
  selected.value = selected.value?.id === item.id ? null : item
}

function goToDetail() {
  if (!selected.value) return
  if (selected.value.entityType==='MERCHANT' && selected.value.merchantId)
    router.push(`/merchants/${selected.value.merchantId}`)
  else if (selected.value.entityType==='PROVIDER' && selected.value.providerId)
    router.push(`/providers/${selected.value.providerId}`)
}

function openCreate() {
  editItem.value = null
  Object.assign(form, { ...emptyForm(), entityType:typeFilter.value })
  showForm.value = true
}

function openEdit(item: BusinessEntityResponse) {
  editItem.value = item
  Object.assign(form, {
    entityType:item.entityType, name:item.name,
    registrationFlow:item.registrationFlow||'', registryName:item.registryName||'',
    country:item.country||'', registeredAddress:item.registeredAddress||'',
    businessEmail:item.businessEmail||'', baseCurrency:item.baseCurrency||'USD',
    websiteUrl:item.websiteUrl||'', mcc:item.mcc||'',
    providerType:item.providerType||'', providerBrand:item.providerBrand||''
  })
  showForm.value = true
}

async function handleSubmit() {
  saving.value = true
  try {
    if (editItem.value) {
      await businessEntityApi.update(editItem.value.id, {
        name:form.name, registrationFlow:form.registrationFlow||undefined,
        registryName:form.registryName||undefined, country:form.country||undefined,
        registeredAddress:form.registeredAddress||undefined,
        businessEmail:form.businessEmail||undefined, baseCurrency:form.baseCurrency||undefined,
        websiteUrl:form.websiteUrl||undefined, mcc:form.mcc||undefined,
        providerType:form.providerType||undefined, providerBrand:form.providerBrand||undefined
      })
      if (selected.value?.id === editItem.value.id) Object.assign(selected.value, {name:form.name})
      toast.add({severity:'success',summary:'Updated',life:2000})
    } else {
      await businessEntityApi.create({
        entityType:form.entityType, name:form.name,
        registrationFlow:form.registrationFlow, registryName:form.registryName,
        country:form.country||undefined, registeredAddress:form.registeredAddress||undefined,
        businessEmail:form.businessEmail||undefined, baseCurrency:form.baseCurrency||undefined,
        websiteUrl:form.websiteUrl||undefined, mcc:form.mcc||undefined,
        providerType:form.providerType||undefined, providerBrand:form.providerBrand||undefined
      })
      toast.add({severity:'success',summary:'Created',life:2000})
    }
    showForm.value = false; load(0); loadAll()
  } catch (e:any) {
    toast.add({severity:'error',summary:e?.response?.data?.message??'Error',life:4000})
  } finally { saving.value = false }
}

function statusSev(s: string) {
  return {ACTIVE:'success',INACTIVE:'warn',DISABLED:'danger'}[s] ?? 'secondary'
}
function fmtDate(iso?: string) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-GB', {day:'2-digit',month:'short',year:'numeric'})
}

onMounted(() => { load(); loadAll() })

// ── Inline components ─────────────────────────────────────────────────────────

const Section = defineComponent({
  props:['title'],
  setup(props,{slots}){
    return ()=>h('div',{},[
      h('p',{class:'text-xs font-bold text-slate-400 uppercase tracking-wider mb-2'},props.title),
      h('div',{class:'space-y-0 bg-slate-50/50 rounded-xl px-3 py-1'},slots.default?.())
    ])
  }
})

const InfoRow = defineComponent({
  props:['label','value','mono'],
  setup(props,{slots}){
    return ()=>h('div',{class:'flex justify-between items-center py-1.5 border-b border-slate-100 last:border-0 gap-2'},[
      h('span',{class:'text-xs text-slate-400 flex-shrink-0'},props.label),
      slots.default
        ?h('div',{},slots.default())
        :h('span',{class:`text-xs font-medium text-slate-700 text-right truncate max-w-[160px] ${props.mono?'font-mono':''}`},props.value??'—')
    ])
  }
})

const StatCard = defineComponent({
  props:['label','value','sub','icon','color'],
  setup(props){
    const bg:Record<string,string> = {blue:'bg-blue-50',purple:'bg-purple-50',emerald:'bg-emerald-50',violet:'bg-violet-50'}
    const ic:Record<string,string> = {blue:'text-blue-600',purple:'text-purple-600',emerald:'text-emerald-600',violet:'text-violet-600'}
    return ()=>h('div',{class:'bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3'},[
      h('div',{class:`w-9 h-9 rounded-lg ${bg[props.color]} flex items-center justify-center flex-shrink-0`},[
        h('i',{class:`pi ${props.icon} text-sm ${ic[props.color]}`})
      ]),
      h('div',{},[
        h('p',{class:'text-xl font-black text-slate-800 leading-tight'},props.value),
        h('p',{class:'text-xs text-slate-400 mt-0.5'},props.sub)
      ])
    ])
  }
})
</script>

<style scoped>
.slide-right-enter-active,.slide-right-leave-active{transition:all .2s ease}
.slide-right-enter-from,.slide-right-leave-to{opacity:0;transform:translateX(20px)}
</style>
