<template>
  <div v-if="loading" class="flex justify-center py-20"><ProgressSpinner /></div>

  <div v-else-if="!terminal" class="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-400">
    <i class="pi pi-tablet text-4xl mb-3 block text-slate-300" />
    <p class="font-medium">Terminal not found</p>
    <Button class="mt-4" label="Back" icon="pi pi-arrow-left" text @click="router.back()" />
  </div>

  <div v-else>
    <!-- ── Header ─────────────────────────────────────────────────────────── -->
    <div class="flex items-center gap-4 mb-6">
      <Button icon="pi pi-arrow-left" text rounded @click="router.back()" />
      <div class="flex-1 min-w-0">
        <div class="flex items-center gap-3 flex-wrap">
          <div class="w-9 h-9 rounded-xl bg-purple-100 flex items-center justify-center flex-shrink-0">
            <i class="pi pi-tablet text-purple-600 text-base" />
          </div>
          <h1 class="text-2xl font-bold text-slate-800">{{ terminal.name }}</h1>
          <Tag :value="terminal.status"
               :severity="terminal.status === 'ACTIVE' ? 'success' : 'danger'" />
        </div>
        <!-- Provider breadcrumb -->
        <div class="flex items-center gap-1.5 mt-1 ml-12">
          <i class="pi pi-server text-slate-400 text-xs" />
          <button
            class="text-purple-500 hover:text-purple-700 hover:underline text-sm transition-colors"
            @click="router.push(`/providers/${terminal.providerId}`)"
          >{{ terminal.providerName }}</button>
          <i class="pi pi-angle-right text-slate-300 text-xs" />
          <span class="text-slate-500 text-sm">{{ terminal.name }}</span>
        </div>
      </div>
      <Button
        :label="terminal.status === 'ACTIVE' ? 'Disable' : 'Enable'"
        :severity="terminal.status === 'ACTIVE' ? 'danger' : 'success'"
        size="small" outlined
        @click="toggleStatus"
      />
    </div>

    <!-- ── Info cards ─────────────────────────────────────────────────────── -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
      <InfoCard label="Provider">
        <button
          class="text-purple-600 hover:text-purple-800 hover:underline text-sm font-semibold transition-colors"
          @click="router.push(`/providers/${terminal.providerId}`)"
        >{{ terminal.providerName }}</button>
      </InfoCard>
      <InfoCard label="State">
        <Tag :value="terminal.status"
             :severity="terminal.status === 'ACTIVE' ? 'success' : 'danger'" />
      </InfoCard>
      <InfoCard label="Description" :value="terminal.description || '—'" />
    </div>

    <!-- ── Connectors using this terminal ────────────────────────────────── -->
    <div class="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <div class="flex items-center gap-2 px-5 py-4 border-b border-slate-100">
        <i class="pi pi-sitemap text-slate-500" />
        <span class="font-semibold text-slate-700">Connectors using this terminal</span>
        <span class="text-xs bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full font-medium">
          {{ connectors.length }}
        </span>
      </div>

      <DataTable :value="connectors" :loading="connLoading" row-hover class="cursor-pointer"
                 @row-click="e => router.push(`/connectors/${e.data.id}`)">
        <Column header="Shop" field="shopName">
          <template #body="{ data }">
            <button
              class="text-blue-600 hover:text-blue-800 hover:underline text-sm font-medium transition-colors"
              @click.stop="router.push(`/shops/${data.shopId}`)"
            >{{ data.shopName }}</button>
          </template>
        </Column>
        <Column field="name" header="Connector Name" />
        <Column header="Method" style="width:110px">
          <template #body="{ data }">
            <Tag :value="data.paymentMethod || '—'" severity="info" />
          </template>
        </Column>
        <Column field="priority" header="Priority" style="width:80px" />
        <Column field="weight"   header="Weight"   style="width:80px" />
        <Column header="Status" style="width:100px">
          <template #body="{ data }">
            <Tag :value="data.status" :severity="data.status === 'ACTIVE' ? 'success' : 'danger'" />
          </template>
        </Column>
        <Column header="" style="width:50px">
          <template #body>
            <i class="pi pi-angle-right text-slate-300" />
          </template>
        </Column>
        <template #empty>
          <div class="text-center py-10 text-slate-400 text-sm">
            No connectors linked to this terminal yet
          </div>
        </template>
      </DataTable>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, defineComponent, h } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast }    from 'primevue/usetoast'
import { terminalApi } from '@/api/terminals'
import { connectorApi } from '@/api/connectors'
import type { TerminalResponse, ConnectorResponse } from '@/types'
import ProgressSpinner from 'primevue/progressspinner'
import DataTable from 'primevue/datatable'
import Column   from 'primevue/column'
import Button   from 'primevue/button'
import Tag      from 'primevue/tag'

const route  = useRoute()
const router = useRouter()
const toast  = useToast()
const id     = route.params.id as string

const terminal   = ref<TerminalResponse | null>(null)
const connectors = ref<ConnectorResponse[]>([])
const loading    = ref(true)
const connLoading = ref(false)

async function loadTerminal() {
  loading.value = true
  try {
    const { data } = await terminalApi.getById(id)
    terminal.value = data.data
  } catch {
    terminal.value = null
  } finally {
    loading.value = false
  }
}

async function loadConnectors() {
  connLoading.value = true
  try {
    const { data } = await connectorApi.list({ pspTerminalId: id, size: 100 })
    connectors.value = data.data.content
  } finally {
    connLoading.value = false
  }
}

async function toggleStatus() {
  if (!terminal.value) return
  const next = terminal.value.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE'
  try {
    await terminalApi.updateStatus(id, next)
    terminal.value.status = next as any
    toast.add({ severity: 'success', summary: `Terminal ${next === 'ACTIVE' ? 'enabled' : 'disabled'}`, life: 2000 })
  } catch { /* ignore */ }
}

onMounted(() => { loadTerminal(); loadConnectors() })

// ── InfoCard with optional slot ───────────────────────────────────────────────
const InfoCard = defineComponent({
  props: ['label', 'value'],
  setup(props, { slots }) {
    return () => h('div', { class: 'bg-white rounded-xl border border-slate-200 px-4 py-3' }, [
      h('p', { class: 'text-xs text-slate-400 mb-1' }, props.label),
      slots.default ? slots.default() : h('p', { class: 'text-sm font-semibold text-slate-700' }, props.value ?? '—')
    ])
  }
})
</script>
