<template>
  <div v-if="loading" class="flex justify-center py-20"><ProgressSpinner /></div>

  <div v-else-if="!connector" class="rounded-xl p-12 text-center" style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);color:#475569">
    <i class="pi pi-sitemap text-4xl mb-3 block" style="color:#64748b" />
    <p class="font-medium">Connector not found</p>
    <Button class="mt-4" label="Back" icon="pi pi-arrow-left" text @click="router.back()" />
  </div>

  <div v-else>
    <!-- ── Header ─────────────────────────────────────────────────────────── -->
    <div class="detail-header">
      <button class="back-btn" @click="router.back()"><i class="pi pi-arrow-left" /></button>
      <span class="entity-chip"><i class="pi pi-sitemap" /></span>
      <div class="flex-1 min-w-0">
        <div class="flex items-center gap-3 flex-wrap">
          <h1 class="text-2xl font-bold" style="color:#f1f5f9;letter-spacing:-0.03em">{{ connector.name }}</h1>
          <Tag :value="connector.status" :severity="connector.status === 'ACTIVE' ? 'success' : 'danger'" />
          <Tag v-if="connector.paymentMethod" :value="connector.paymentMethod" severity="info" />
        </div>

        <!-- Breadcrumb: Shop → Connector → Terminal → Provider -->
        <div class="flex items-center gap-1.5 mt-1 ml-12 flex-wrap">
          <button class="text-blue-400 hover:text-blue-300 hover:underline text-xs transition-colors"
                  @click="router.push(`/shops/${connector.shopId}`)">
            {{ connector.shopName }}
          </button>
          <i class="pi pi-angle-right text-xs" style="color:#64748b" />
          <span class="text-xs" style="color:#64748b">{{ connector.name }}</span>
          <i class="pi pi-angle-right text-xs" style="color:#64748b" />
          <button class="text-purple-400 hover:text-purple-300 hover:underline text-xs transition-colors"
                  @click="router.push(`/terminals/${connector.pspTerminalId}`)">
            {{ connector.pspTerminalName }}
          </button>
          <i class="pi pi-angle-right text-xs" style="color:#64748b" />
          <button class="text-purple-400 hover:text-purple-300 hover:underline text-xs transition-colors"
                  @click="router.push(`/providers/${connector.providerId ?? ''}`)">
            {{ connector.providerName }}
          </button>
        </div>
      </div>

      <div class="flex gap-2">
        <Button
          :label="connector.status === 'ACTIVE' ? 'Disable' : 'Enable'"
          :severity="connector.status === 'ACTIVE' ? 'danger' : 'success'"
          size="small" outlined
          @click="toggleStatus"
        />
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">

      <!-- ── Left: Config ──────────────────────────────────────────────── -->
      <div class="space-y-4">

        <!-- Routing -->
        <Section title="Routing" icon="pi-share-alt">
          <div class="grid grid-cols-2 gap-3 text-sm">
            <InfoRow label="Payment Method"   :value="connector.paymentMethod || '—'" />
            <InfoRow label="Terminal Currency" :value="connector.terminalCurrency || '—'" />
            <InfoRow label="Priority"          :value="String(connector.priority)" />
            <InfoRow label="Weight"            :value="String(connector.weight)" />
          </div>
        </Section>

        <!-- Commissions -->
        <Section title="Commission Settings" icon="pi-percentage">
          <div class="grid grid-cols-2 gap-3 text-sm">
            <InfoRow label="DP Min Commission"  :value="fmt(connector.dpMinCommission)" />
            <InfoRow label="DP Commission %"    :value="fmtPct(connector.dpCommissionPercent)" />
            <InfoRow label="WD Min Commission"  :value="fmt(connector.wdMinCommission)" />
            <InfoRow label="WD Commission %"    :value="fmtPct(connector.wdCommissionPercent)" />
          </div>
        </Section>

        <!-- Linked entities -->
        <Section title="Linked Entities" icon="pi-link">
          <div class="space-y-2.5 text-sm">
            <div class="flex items-center justify-between py-1" style="border-bottom:1px solid rgba(255,255,255,0.05)">
              <span style="color:#475569">Shop</span>
              <button class="text-blue-400 hover:text-blue-300 hover:underline font-medium transition-colors"
                      @click="router.push(`/shops/${connector.shopId}`)">
                {{ connector.shopName }}
              </button>
            </div>
            <div class="flex items-center justify-between py-1" style="border-bottom:1px solid rgba(255,255,255,0.05)">
              <span style="color:#475569">PSP Terminal</span>
              <button class="text-purple-400 hover:text-purple-300 hover:underline font-medium transition-colors"
                      @click="router.push(`/terminals/${connector.pspTerminalId}`)">
                {{ connector.pspTerminalName }}
              </button>
            </div>
            <div class="flex items-center justify-between py-1">
              <span style="color:#475569">Provider</span>
              <button class="text-purple-400 hover:text-purple-300 hover:underline font-medium transition-colors"
                      @click="router.push(`/providers/${connector.providerId ?? ''}`)">
                {{ connector.providerName }}
              </button>
            </div>
          </div>
        </Section>
      </div>

      <!-- ── Right: Filters ───────────────────────────────────────────── -->
      <div>
        <Section title="Connector Filters" icon="pi-filter">
          <template #action>
            <Button label="Edit Filters" icon="pi pi-pencil" size="small" text @click="openEditFilters" />
          </template>

          <div v-if="connector.filters && connector.filters.length" class="space-y-2">
            <div
              v-for="f in connector.filters"
              :key="f.id"
              class="flex items-center justify-between p-3 rounded-xl text-sm"
              style="background:rgba(255,255,255,0.04)"
            >
              <div class="flex items-center gap-2">
                <span class="w-2 h-2 rounded-full bg-blue-400 flex-shrink-0" />
                <span class="font-medium text-xs uppercase tracking-wide" style="color:#94a3b8">
                  {{ f.filterType.replace(/_/g, ' ') }}
                </span>
              </div>
              <code class="text-xs px-2 py-0.5 rounded max-w-[200px] truncate" style="color:#cbd5e1;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.08)">
                {{ f.filterValue }}
              </code>
            </div>
          </div>
          <div v-else class="py-6 text-center text-sm" style="color:#475569">
            No filters configured — connector accepts all traffic
          </div>
        </Section>
      </div>
    </div>

    <!-- ── Edit Filters Dialog ──────────────────────────────────────────── -->
    <Dialog v-model:visible="showFilters" header="Edit Connector Filters"
            :modal="true" :style="{ width: '560px' }">
      <div class="pt-2 space-y-3">
        <div v-for="(f, i) in filterRows" :key="i" class="flex gap-2 items-start">
          <Select v-model="f.filterType" :options="filterTypeOptions" option-label="label" option-value="value"
                  placeholder="Filter type" class="flex-1" />
          <InputText v-model="f.filterValue" placeholder="Value" class="flex-1" />
          <Button icon="pi pi-trash" severity="danger" text rounded size="small" @click="filterRows.splice(i, 1)" />
        </div>
        <Button label="Add Filter" icon="pi pi-plus" text size="small" @click="addFilter" />
        <div class="flex justify-end gap-2 pt-2" style="border-top:1px solid rgba(255,255,255,0.07)">
          <Button label="Cancel" severity="secondary" text @click="showFilters = false" />
          <Button label="Save Filters" :loading="filterSaving" @click="saveFilters" />
        </div>
      </div>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, defineComponent, h } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast }     from 'primevue/usetoast'
import { connectorApi } from '@/api/connectors'
import type { ConnectorResponse } from '@/types'
import ProgressSpinner from 'primevue/progressspinner'
import Button    from 'primevue/button'
import Tag       from 'primevue/tag'
import Select    from 'primevue/select'
import InputText from 'primevue/inputtext'
import Dialog    from 'primevue/dialog'

const route  = useRoute()
const router = useRouter()
const toast  = useToast()
const id     = route.params.id as string

const connector = ref<ConnectorResponse | null>(null)
const loading   = ref(true)

async function load() {
  loading.value = true
  try {
    const { data } = await connectorApi.getById(id)
    connector.value = data.data
  } catch {
    connector.value = null
  } finally {
    loading.value = false
  }
}

async function toggleStatus() {
  if (!connector.value) return
  const next = connector.value.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE'
  try {
    await connectorApi.updateStatus(id, next)
    connector.value.status = next as any
    toast.add({ severity: 'success', summary: `Connector ${next === 'ACTIVE' ? 'enabled' : 'disabled'}`, life: 2000 })
  } catch { /* ignore */ }
}

// ── Filters ───────────────────────────────────────────────────────────────────

const showFilters   = ref(false)
const filterSaving  = ref(false)
const filterRows    = ref<{ filterType: string; filterValue: string }[]>([])

const filterTypeOptions = [
  { label: 'Currency',         value: 'CURRENCY'         },
  { label: 'Payment Method',   value: 'PAYMENT_METHOD'   },
  { label: 'Payment Type',     value: 'PAYMENT_TYPE'     },
  { label: 'Card Type',        value: 'CARD_TYPE'        },
  { label: 'Country',          value: 'COUNTRY'          },
  { label: 'Amount Min',       value: 'AMOUNT_MIN'       },
  { label: 'Amount Max',       value: 'AMOUNT_MAX'       },
  { label: 'IP Version',       value: 'IP_VERSION'       },
  { label: 'IP Country',       value: 'IP_COUNTRY'       },
  { label: 'Email Whitelist',  value: 'EMAIL_WHITELIST'  },
  { label: 'Email Blacklist',  value: 'EMAIL_BLACKLIST'  },
  { label: 'Routing Group',    value: 'ROUTING_GROUP'    }
]

function openEditFilters() {
  filterRows.value = (connector.value?.filters ?? []).map(f => ({ filterType: f.filterType, filterValue: f.filterValue }))
  showFilters.value = true
}
function addFilter() { filterRows.value.push({ filterType: '', filterValue: '' }) }

async function saveFilters() {
  filterSaving.value = true
  try {
    await connectorApi.updateFilters(id, filterRows.value.filter(f => f.filterType && f.filterValue))
    showFilters.value = false
    toast.add({ severity: 'success', summary: 'Filters saved', life: 2000 })
    load()
  } catch (e: any) {
    toast.add({ severity: 'error', summary: e?.response?.data?.message ?? 'Error', life: 4000 })
  } finally { filterSaving.value = false }
}

onMounted(load)

// ── Formatters ────────────────────────────────────────────────────────────────
function fmt(v?: number | null)    { return v != null ? v.toFixed(2) : '—' }
function fmtPct(v?: number | null) { return v != null ? v + '%' : '—' }

// ── Inline components ─────────────────────────────────────────────────────────

const InfoRow = defineComponent({
  props: ['label', 'value'],
  // Render function: the production Vue build has no runtime template compiler
  setup(props) {
    return () => h('div', { class: 'flex justify-between items-center py-1 last:border-0', style: 'border-bottom:1px solid rgba(255,255,255,0.05)' }, [
      h('span', { class: 'text-xs', style: 'color:#94a3b8' }, props.label),
      h('span', { class: 'font-semibold text-xs', style: 'color:#cbd5e1' }, props.value)
    ])
  }
})

const Section = defineComponent({
  props: ['title', 'icon'],
  setup(props, { slots }) {
    return () => h('div', { class: 'rounded-xl overflow-hidden', style: 'background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08)' }, [
      h('div', { class: 'flex items-center justify-between px-4 py-3', style: 'border-bottom:1px solid rgba(255,255,255,0.07);background:rgba(255,255,255,0.02)' }, [
        h('div', { class: 'flex items-center gap-2' }, [
          h('i', { class: `pi ${props.icon} text-sm`, style: 'color:#64748b' }),
          h('span', { class: 'font-semibold text-sm', style: 'color:#cbd5e1' }, props.title)
        ]),
        slots.action?.()
      ]),
      h('div', { class: 'p-4' }, slots.default?.())
    ])
  }
})
</script>
