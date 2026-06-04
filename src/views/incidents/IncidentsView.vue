<template>
  <div>
    <div class="flex items-center justify-between mb-6">
      <div>
        <h1 class="text-2xl font-bold text-slate-800">Incidents</h1>
        <p class="text-slate-500 text-sm mt-0.5">Track operational issues and access response runbooks</p>
      </div>
      <div class="flex gap-2">
        <Button label="Runbooks" icon="pi pi-book" severity="secondary" @click="showRunbooks = true" />
        <Button
          v-if="can('PAYMENT_MANAGE')"
          label="Open Incident"
          icon="pi pi-plus"
          @click="openCreate"
        />
      </div>
    </div>

    <!-- ── Active incidents ────────────────────────────────────────────────── -->
    <div class="mb-4 flex items-center gap-3">
      <span class="text-sm font-medium text-slate-600">Filter:</span>
      <div class="flex gap-1.5">
        <button
          v-for="f in filters"
          :key="f.value"
          :class="[
            'px-3 py-1 rounded-full text-xs font-semibold transition-colors',
            activeFilter === f.value
              ? 'bg-blue-600 text-white'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          ]"
          @click="activeFilter = f.value; load()"
        >
          {{ f.label }}
        </button>
      </div>
    </div>

    <div class="space-y-3 mb-6">
      <div v-if="loading" class="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-400">
        <i class="pi pi-spin pi-spinner text-2xl" />
      </div>

      <div v-else-if="!items.length" class="bg-white rounded-xl border border-slate-200 p-10 text-center">
        <i class="pi pi-check-circle text-green-400 text-3xl mb-3 block" />
        <p class="text-slate-500 font-medium">No active incidents</p>
        <p class="text-slate-400 text-sm mt-1">All systems operational</p>
      </div>

      <div
        v-for="inc in items"
        :key="inc.id"
        :class="[
          'bg-white rounded-xl border p-4 transition-shadow hover:shadow-sm cursor-pointer',
          inc.severity === 'SEV1' ? 'border-red-300 bg-red-50/30' :
          inc.severity === 'SEV2' ? 'border-orange-300 bg-orange-50/20' :
          inc.severity === 'SEV3' ? 'border-amber-200' : 'border-slate-200'
        ]"
        @click="openDetail(inc)"
      >
        <div class="flex items-start gap-3">
          <!-- Severity badge -->
          <div :class="['flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center font-bold text-sm',
                         sevBg(inc.severity)]">
            {{ inc.severity }}
          </div>

          <!-- Content -->
          <div class="flex-1 min-w-0">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="font-semibold text-slate-800">{{ inc.title }}</span>
              <Tag :value="inc.status" :severity="statusSeverity(inc.status)" class="text-xs" />
              <span class="text-xs text-slate-400 bg-slate-100 px-2 py-0.5 rounded">
                {{ typeLabel(inc.incidentType) }}
              </span>
              <span v-if="inc.runbookId" class="text-xs text-blue-500 hover:underline"
                    @click.stop="openRunbook(inc.runbookId!)">
                📋 Runbook
              </span>
            </div>
            <p v-if="inc.description" class="text-sm text-slate-500 mt-1 line-clamp-2">{{ inc.description }}</p>
            <p class="text-xs text-slate-400 mt-1.5">{{ inc.severityDescription }}</p>
          </div>

          <!-- Actions -->
          <div class="flex-shrink-0 flex gap-1.5" @click.stop>
            <Button
              v-if="inc.status === 'OPEN'"
              label="Acknowledge"
              size="small" severity="secondary" text
              :loading="actionId === inc.id + ':ack'"
              @click="doAcknowledge(inc)"
            />
            <Button
              v-if="inc.status !== 'RESOLVED' && can('PAYMENT_MANAGE')"
              label="Resolve"
              size="small" severity="success" text
              @click="openResolve(inc)"
            />
            <span class="text-xs text-slate-400 self-center ml-1">{{ fmtAge(inc.createdAt) }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Pagination -->
    <div v-if="total > pageSize" class="flex justify-center">
      <Paginator :rows="pageSize" :total-records="total" @page="e => load(e.page)" />
    </div>

    <!-- ── Create Incident dialog ──────────────────────────────────────────── -->
    <Dialog v-model:visible="showCreate" header="Open New Incident" :modal="true" :style="{ width: '480px' }">
      <form class="pt-2 flex flex-col gap-4" @submit.prevent="doCreate">
        <div class="flex flex-col gap-1.5">
          <label class="text-sm font-medium text-slate-700">Incident Type *</label>
          <Select v-model="form.incidentType" :options="incidentTypeOptions" option-label="label" option-value="value"
                  required placeholder="Select type" @change="onTypeChange" />
        </div>
        <div class="flex flex-col gap-1.5">
          <label class="text-sm font-medium text-slate-700">Severity</label>
          <Select v-model="form.severity" :options="severityOptions" option-label="label" option-value="value"
                  placeholder="Use type default" show-clear />
        </div>
        <div class="flex flex-col gap-1.5">
          <label class="text-sm font-medium text-slate-700">Title *</label>
          <InputText v-model="form.title" required placeholder="Brief description" />
        </div>
        <div class="flex flex-col gap-1.5">
          <label class="text-sm font-medium text-slate-700">Description</label>
          <Textarea v-model="form.description" rows="3" class="w-full resize-none" />
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <Button label="Cancel" severity="secondary" text @click="showCreate = false" />
          <Button label="Open Incident" type="submit" severity="danger" :loading="saving" />
        </div>
      </form>
    </Dialog>

    <!-- ── Resolve dialog ─────────────────────────────────────────────────── -->
    <Dialog v-model:visible="showResolveDialog" header="Resolve Incident" :modal="true" :style="{ width: '440px' }">
      <form class="pt-2 flex flex-col gap-4" @submit.prevent="doResolve">
        <p class="text-sm text-slate-600">
          Resolving: <strong>{{ resolveTarget?.title }}</strong>
        </p>
        <div class="flex flex-col gap-1.5">
          <label class="text-sm font-medium text-slate-700">
            Resolution Notes <span class="text-red-500">*</span>
          </label>
          <Textarea v-model="resolutionNotes" rows="4" required
                    :class="{ 'p-invalid': resolveSubmitted && resolutionNotes.trim().length < 10 }"
                    class="w-full resize-none" placeholder="Describe how the incident was resolved (min 10 chars)" />
          <small v-if="resolveSubmitted && resolutionNotes.trim().length < 10" class="text-red-500">
            Please provide at least 10 characters.
          </small>
        </div>
        <div class="flex justify-end gap-2">
          <Button label="Cancel" severity="secondary" text @click="showResolveDialog = false" />
          <Button label="Mark Resolved" type="submit" severity="success" :loading="saving" />
        </div>
      </form>
    </Dialog>

    <!-- ── Runbooks panel ─────────────────────────────────────────────────── -->
    <Dialog v-model:visible="showRunbooks" header="Operational Runbooks" :modal="true"
            :style="{ width: '720px', maxHeight: '80vh' }" :draggable="false">
      <div v-if="!selectedRunbook" class="grid grid-cols-2 gap-3 pt-2">
        <button
          v-for="rb in runbooks"
          :key="rb.id"
          class="bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl p-4 text-left transition-colors"
          @click="selectedRunbook = rb"
        >
          <div class="flex items-center gap-2 mb-2">
            <span :class="['px-2 py-0.5 rounded text-xs font-bold', sevBg(rb.severity)]">{{ rb.severity }}</span>
            <span class="font-semibold text-slate-700 text-sm">{{ rb.title }}</span>
          </div>
          <p class="text-xs text-slate-500 line-clamp-2">{{ rb.detectionCriteria }}</p>
        </button>
        <div v-if="runbookLoading" class="col-span-2 text-center py-8 text-slate-400">
          <i class="pi pi-spin pi-spinner text-2xl" />
        </div>
      </div>

      <div v-else class="pt-2 space-y-4 overflow-y-auto max-h-[60vh]">
        <button class="flex items-center gap-1.5 text-sm text-blue-500 hover:text-blue-700"
                @click="selectedRunbook = null">
          <i class="pi pi-arrow-left text-xs" /> Back to runbooks
        </button>

        <div class="flex items-center gap-3">
          <span :class="['px-2.5 py-1 rounded font-bold text-sm', sevBg(selectedRunbook.severity)]">
            {{ selectedRunbook.severity }}
          </span>
          <h3 class="text-lg font-bold text-slate-800">{{ selectedRunbook.title }}</h3>
        </div>

        <RunbookSection title="Detection Criteria" icon="pi-eye" color="blue">
          <p class="text-sm text-slate-600">{{ selectedRunbook.detectionCriteria }}</p>
        </RunbookSection>

        <RunbookSection title="Immediate Actions" icon="pi-bolt" color="red">
          <ol class="list-none space-y-1.5">
            <li v-for="(step, i) in selectedRunbook.immediateActions" :key="i"
                class="text-sm text-slate-700">{{ step }}</li>
          </ol>
        </RunbookSection>

        <RunbookSection title="Resolution Steps" icon="pi-check-circle" color="green">
          <ol class="list-none space-y-1.5">
            <li v-for="(step, i) in selectedRunbook.resolutionSteps" :key="i"
                class="text-sm text-slate-700">{{ step }}</li>
          </ol>
        </RunbookSection>

        <RunbookSection title="Escalation" icon="pi-users" color="orange">
          <p class="text-sm text-slate-600">{{ selectedRunbook.escalation }}</p>
        </RunbookSection>

        <RunbookSection title="Communication Template" icon="pi-envelope" color="purple">
          <p class="text-sm text-slate-600 italic bg-slate-50 p-3 rounded border border-slate-200">
            {{ selectedRunbook.communicationTemplate }}
          </p>
        </RunbookSection>

        <RunbookSection title="Rollback Procedure" icon="pi-undo" color="slate">
          <p class="text-sm text-slate-600">{{ selectedRunbook.rollbackProcedure }}</p>
        </RunbookSection>
      </div>
    </Dialog>

  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, defineComponent, h } from 'vue'
import { useToast }     from 'primevue/usetoast'
import { usePermission } from '@/composables/usePermission'
import { incidentsApi } from '@/api/incidents'
import type { IncidentResponse, IncidentType, IncidentSeverity, RunbookEntry } from '@/types'

import Button    from 'primevue/button'
import Tag       from 'primevue/tag'
import Dialog    from 'primevue/dialog'
import Select    from 'primevue/select'
import InputText from 'primevue/inputtext'
import Textarea  from 'primevue/textarea'
import Paginator from 'primevue/paginator'

const toast   = useToast()
const { can } = usePermission()

// ── List ──────────────────────────────────────────────────────────────────────

const items       = ref<IncidentResponse[]>([])
const total       = ref(0)
const loading     = ref(false)
const pageSize    = 10
const actionId    = ref('')
const activeFilter = ref<'open' | 'all'>('open')

const filters = [
  { label: 'Active',  value: 'open' },
  { label: 'All',     value: 'all'  }
]

async function load(page = 0) {
  loading.value = true
  try {
    const all = activeFilter.value === 'all'
    const { data } = await incidentsApi.list({ page, size: pageSize, all })
    items.value = data.data.content
    total.value = data.data.totalElements
  } catch {
    toast.add({ severity: 'error', summary: 'Error', detail: 'Failed to load incidents', life: 3000 })
  } finally {
    loading.value = false
  }
}

// ── Create ────────────────────────────────────────────────────────────────────

const showCreate = ref(false)
const saving     = ref(false)
const form       = reactive({ incidentType: '' as IncidentType, severity: null as IncidentSeverity | null, title: '', description: '' })

function openCreate() {
  Object.assign(form, { incidentType: '' as IncidentType, severity: null, title: '', description: '' })
  showCreate.value = true
}

function onTypeChange() {
  const defaults: Record<string, string> = {
    PROVIDER_DOWN: 'PSP Unavailable',      DB_OUTAGE: 'Database Outage',
    WEBHOOK_STORM: 'Webhook Failure Spike', PAYMENT_STUCK: 'Stuck Payments Detected',
    SETTLEMENT_MISMATCH: 'Settlement Mismatch', FRAUD_SPIKE: 'High Decline Rate Detected'
  }
  if (form.incidentType && defaults[form.incidentType]) form.title = defaults[form.incidentType]
}

async function doCreate() {
  if (!form.incidentType || !form.title) return
  saving.value = true
  try {
    await incidentsApi.create({
      incidentType: form.incidentType,
      severity:     form.severity ?? undefined,
      title:        form.title,
      description:  form.description || undefined
    })
    showCreate.value = false
    toast.add({ severity: 'success', summary: 'Incident Opened', detail: form.title, life: 3000 })
    await load()
  } catch (e: any) {
    toast.add({ severity: 'error', summary: 'Error', detail: e.response?.data?.message ?? 'Failed', life: 4000 })
  } finally {
    saving.value = false
  }
}

// ── Acknowledge ───────────────────────────────────────────────────────────────

async function doAcknowledge(inc: IncidentResponse) {
  actionId.value = inc.id + ':ack'
  try {
    await incidentsApi.acknowledge(inc.id)
    toast.add({ severity: 'info', summary: 'Acknowledged', detail: inc.title, life: 3000 })
    await load()
  } catch (e: any) {
    toast.add({ severity: 'error', summary: 'Error', detail: e.response?.data?.message ?? 'Failed', life: 4000 })
  } finally {
    actionId.value = ''
  }
}

// ── Resolve ───────────────────────────────────────────────────────────────────

const showResolveDialog = ref(false)
const resolveTarget     = ref<IncidentResponse | null>(null)
const resolutionNotes   = ref('')
const resolveSubmitted  = ref(false)

function openResolve(inc: IncidentResponse) {
  resolveTarget.value   = inc
  resolutionNotes.value = ''
  resolveSubmitted.value = false
  showResolveDialog.value = true
}

async function doResolve() {
  resolveSubmitted.value = true
  if (resolutionNotes.value.trim().length < 10) return
  saving.value = true
  try {
    await incidentsApi.resolve(resolveTarget.value!.id, resolutionNotes.value.trim())
    showResolveDialog.value = false
    toast.add({ severity: 'success', summary: 'Resolved', detail: resolveTarget.value!.title, life: 3000 })
    await load()
  } catch (e: any) {
    toast.add({ severity: 'error', summary: 'Error', detail: e.response?.data?.message ?? 'Failed', life: 4000 })
  } finally {
    saving.value = false
  }
}

// ── Runbooks ──────────────────────────────────────────────────────────────────

const showRunbooks     = ref(false)
const runbooks         = ref<RunbookEntry[]>([])
const runbookLoading   = ref(false)
const selectedRunbook  = ref<RunbookEntry | null>(null)

async function loadRunbooks() {
  if (runbooks.value.length) return
  runbookLoading.value = true
  try {
    const { data } = await incidentsApi.runbooks()
    runbooks.value = Array.isArray(data.data) ? data.data : Object.values(data.data as any)
  } catch {
    toast.add({ severity: 'error', summary: 'Error', detail: 'Failed to load runbooks', life: 3000 })
  } finally {
    runbookLoading.value = false
  }
}

function openRunbook(id: string) {
  const rb = runbooks.value.find(r => r.id === id)
  if (rb) { selectedRunbook.value = rb; showRunbooks.value = true }
  else    { showRunbooks.value = true }
}

function openDetail(inc: IncidentResponse) {
  // future: navigate to detail page
}

// ── Options ───────────────────────────────────────────────────────────────────

const incidentTypeOptions = [
  { label: 'Provider Down',         value: 'PROVIDER_DOWN'       },
  { label: 'Database Outage',       value: 'DB_OUTAGE'           },
  { label: 'Webhook Storm',         value: 'WEBHOOK_STORM'       },
  { label: 'Payments Stuck',        value: 'PAYMENT_STUCK'       },
  { label: 'Settlement Mismatch',   value: 'SETTLEMENT_MISMATCH' },
  { label: 'Fraud Spike',           value: 'FRAUD_SPIKE'         },
  { label: 'Manual',                value: 'MANUAL'              }
]

const severityOptions = [
  { label: 'SEV1 — Real money flow stopped', value: 'SEV1' },
  { label: 'SEV2 — Partial degradation',     value: 'SEV2' },
  { label: 'SEV3 — Delayed processing',      value: 'SEV3' },
  { label: 'SEV4 — Non-critical',            value: 'SEV4' }
]

// ── Helpers ───────────────────────────────────────────────────────────────────

function sevBg(sev: IncidentSeverity) {
  return { SEV1: 'bg-red-100 text-red-700', SEV2: 'bg-orange-100 text-orange-700',
           SEV3: 'bg-amber-100 text-amber-700', SEV4: 'bg-slate-100 text-slate-600' }[sev]
}

function statusSeverity(s: IncidentStatus) {
  return { OPEN: 'danger', ACKNOWLEDGED: 'warn', RESOLVED: 'success' }[s] ?? 'secondary'
}

function typeLabel(t: IncidentType) {
  return { PROVIDER_DOWN: 'Provider Down', DB_OUTAGE: 'DB Outage', WEBHOOK_STORM: 'Webhook Storm',
           PAYMENT_STUCK: 'Stuck Payments', SETTLEMENT_MISMATCH: 'Settlement Mismatch',
           FRAUD_SPIKE: 'Fraud Spike', MANUAL: 'Manual' }[t] ?? t
}

function fmtAge(iso: string) {
  const min = Math.floor((Date.now() - new Date(iso).getTime()) / 60_000)
  if (min < 60)  return `${min}m ago`
  const h = Math.floor(min / 60)
  if (h < 24)    return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}

// ── Inline RunbookSection ─────────────────────────────────────────────────────

const RunbookSection = defineComponent({
  props: ['title', 'icon', 'color'],
  setup(props, { slots }) {
    const colorMap: Record<string, string> = {
      blue: 'text-blue-500 bg-blue-50', red: 'text-red-500 bg-red-50',
      green: 'text-green-600 bg-green-50', orange: 'text-orange-500 bg-orange-50',
      purple: 'text-purple-500 bg-purple-50', slate: 'text-slate-500 bg-slate-50'
    }
    return () => h('div', { class: 'border border-slate-100 rounded-xl p-4' }, [
      h('div', { class: 'flex items-center gap-2 mb-2' }, [
        h('div', { class: `w-6 h-6 rounded flex items-center justify-center ${colorMap[props.color ?? 'slate']}` },
          [h('i', { class: `pi ${props.icon} text-xs` })]),
        h('h4', { class: 'font-semibold text-slate-700 text-sm' }, props.title)
      ]),
      slots.default?.()
    ])
  }
})

onMounted(() => {
  load()
  loadRunbooks()
})
</script>
