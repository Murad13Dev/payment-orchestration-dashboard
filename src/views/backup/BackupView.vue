<template>
  <div>
    <div class="flex items-center justify-between mb-6">
      <div>
        <h1 class="text-2xl font-bold text-slate-800">Backup Status</h1>
        <p class="text-slate-500 text-sm mt-0.5">Monitor backup health and register manual backups</p>
      </div>
      <div class="flex gap-2">
        <Button icon="pi pi-refresh" text label="Refresh" :loading="statusLoading" @click="loadStatus" />
        <Button
          v-if="can('ADMIN_USER_MANAGE')"
          icon="pi pi-plus"
          label="Register Backup"
          @click="showForm = true"
        />
      </div>
    </div>

    <!-- ── Overall health banner ───────────────────────────────────────────── -->
    <div v-if="status" :class="[
      'rounded-xl p-4 mb-6 flex items-center gap-4 border',
      status.overallHealth === 'HEALTHY'
        ? 'bg-emerald-50 border-emerald-200'
        : 'bg-red-50 border-red-200'
    ]">
      <i :class="[
        'pi text-2xl flex-shrink-0',
        status.overallHealth === 'HEALTHY' ? 'pi-shield text-emerald-500' : 'pi-exclamation-triangle text-red-500'
      ]" />
      <div class="flex-1">
        <p :class="['font-bold text-base', status.overallHealth === 'HEALTHY' ? 'text-emerald-700' : 'text-red-700']">
          {{ status.overallHealth === 'HEALTHY' ? 'All backups are current' : 'Backup health degraded — action required' }}
        </p>
        <p class="text-sm text-slate-500 mt-0.5 leading-snug">{{ status.restoreRunbookHint }}</p>
      </div>
    </div>

    <!-- ── Per-type status cards ────────────────────────────────────────────── -->
    <div v-if="status" class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
      <div
        v-for="type in backupTypes"
        :key="type"
        class="bg-white rounded-xl border border-slate-200 p-4"
      >
        <div class="flex items-center justify-between mb-3">
          <div class="flex items-center gap-2">
            <div :class="['w-8 h-8 rounded-lg flex items-center justify-center', typeIconBg(type)]">
              <i :class="['pi text-sm', typeIcon(type)]" />
            </div>
            <span class="font-semibold text-slate-700 text-sm">{{ typeLabel(type) }}</span>
          </div>
          <span :class="['text-xs font-bold px-2 py-0.5 rounded-full',
                          statusBadge(status.latestPerType[type]?.status)]">
            {{ status.latestPerType[type]?.status ?? 'NO RECORD' }}
          </span>
        </div>

        <div v-if="status.latestPerType[type]" class="space-y-1 text-xs text-slate-500">
          <div class="flex justify-between">
            <span>Last success</span>
            <span class="font-medium text-slate-700">
              {{ status.latestPerType[type]!.completedAt
                 ? fmtAge(status.latestPerType[type]!.completedAt!) : '—' }}
            </span>
          </div>
          <div v-if="status.latestPerType[type]!.sizeBytes" class="flex justify-between">
            <span>Size</span>
            <span class="font-medium text-slate-700">{{ fmtBytes(status.latestPerType[type]!.sizeBytes!) }}</span>
          </div>
          <div v-if="status.latestPerType[type]!.ageMinutes != null" class="flex justify-between">
            <span>Age</span>
            <span :class="['font-medium', (status.latestPerType[type]!.ageMinutes! > 26 * 60) ? 'text-red-600' : 'text-slate-700']">
              {{ fmtMinutes(status.latestPerType[type]!.ageMinutes!) }}
            </span>
          </div>
        </div>
        <div v-else class="text-xs text-slate-400 italic">No backup recorded yet</div>
      </div>
    </div>

    <!-- ── History table ────────────────────────────────────────────────────── -->
    <div class="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <div class="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
        <h3 class="font-semibold text-slate-700">Backup History</h3>
        <Button icon="pi pi-refresh" text size="small" :loading="historyLoading" @click="loadHistory(0)" />
      </div>
      <DataTable :value="history" :loading="historyLoading" :rows="20"
                 :total-records="historyTotal" lazy paginator @page="e => loadHistory(e.page)">
        <Column header="Type" style="width:130px">
          <template #body="{ data }">
            <div class="flex items-center gap-1.5">
              <i :class="['pi text-xs', typeIcon(data.backupType)]" />
              <span class="text-sm">{{ typeLabel(data.backupType) }}</span>
            </div>
          </template>
        </Column>
        <Column header="Status" style="width:110px">
          <template #body="{ data }">
            <Tag :value="data.status" :severity="tagSeverity(data.status)" />
          </template>
        </Column>
        <Column header="Size" style="width:100px">
          <template #body="{ data }">
            <span class="text-sm text-slate-600">{{ data.sizeBytes ? fmtBytes(data.sizeBytes) : '—' }}</span>
          </template>
        </Column>
        <Column header="Checksum" style="width:130px">
          <template #body="{ data }">
            <code v-if="data.checksum" class="text-xs text-slate-400 truncate block max-w-[120px]"
                  v-tooltip="data.checksum">
              {{ data.checksum.substring(0, 12) }}…
            </code>
            <span v-else class="text-slate-300 text-sm">—</span>
          </template>
        </Column>
        <Column header="Started" style="width:155px">
          <template #body="{ data }">
            <span class="text-xs text-slate-500">{{ fmtDate(data.startedAt) }}</span>
          </template>
        </Column>
        <Column header="Completed" style="width:155px">
          <template #body="{ data }">
            <span class="text-xs text-slate-500">{{ data.completedAt ? fmtDate(data.completedAt) : '—' }}</span>
          </template>
        </Column>
        <Column field="notes" header="Notes">
          <template #body="{ data }">
            <span class="text-xs text-slate-500">{{ data.notes ?? '—' }}</span>
          </template>
        </Column>
        <template #empty>
          <div class="text-center py-10 text-slate-400 text-sm">No backup records found</div>
        </template>
      </DataTable>
    </div>

    <!-- ── Register backup dialog ───────────────────────────────────────────── -->
    <Dialog v-model:visible="showForm" header="Register Backup" :modal="true" :style="{ width: '440px' }">
      <form class="pt-2 flex flex-col gap-4" @submit.prevent="doRegister">
        <div class="flex flex-col gap-1.5">
          <label class="text-sm font-medium text-slate-700">Backup Type *</label>
          <Select v-model="form.backupType" :options="backupTypeOptions" option-label="label" option-value="value"
                  required placeholder="Select type" />
        </div>
        <div class="flex flex-col gap-1.5">
          <label class="text-sm font-medium text-slate-700">Status *</label>
          <Select v-model="form.status" :options="backupStatusOptions" option-label="label" option-value="value"
                  required placeholder="Select status" />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Started At *</label>
            <InputText v-model="form.startedAt" type="datetime-local" required />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Completed At</label>
            <InputText v-model="form.completedAt" type="datetime-local" />
          </div>
        </div>
        <div class="flex flex-col gap-1.5">
          <label class="text-sm font-medium text-slate-700">Size (bytes)</label>
          <InputNumber v-model="form.sizeBytes" :use-grouping="false" placeholder="e.g. 104857600" />
        </div>
        <div class="flex flex-col gap-1.5">
          <label class="text-sm font-medium text-slate-700">Checksum (SHA-256)</label>
          <InputText v-model="form.checksum" placeholder="abc123…" />
        </div>
        <div class="flex flex-col gap-1.5">
          <label class="text-sm font-medium text-slate-700">Notes</label>
          <InputText v-model="form.notes" placeholder="Optional notes" />
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <Button label="Cancel" severity="secondary" text @click="showForm = false" />
          <Button label="Register" type="submit" :loading="saving" />
        </div>
      </form>
    </Dialog>

  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { useToast }      from 'primevue/usetoast'
import { usePermission } from '@/composables/usePermission'
import { backupApi }     from '@/api/backup'
import type { BackupStatusResponse, BackupRecordResponse, BackupType, BackupStatus } from '@/types'

import DataTable  from 'primevue/datatable'
import Column     from 'primevue/column'
import Button     from 'primevue/button'
import Dialog     from 'primevue/dialog'
import Select     from 'primevue/select'
import InputText  from 'primevue/inputtext'
import InputNumber from 'primevue/inputnumber'
import Tag        from 'primevue/tag'

const toast   = useToast()
const { can } = usePermission()

const backupTypes: BackupType[] = ['DB_FULL', 'DB_WAL', 'FILE_STORAGE']

// ── Status ────────────────────────────────────────────────────────────────────

const status        = ref<BackupStatusResponse | null>(null)
const statusLoading = ref(false)

async function loadStatus() {
  statusLoading.value = true
  try {
    const { data } = await backupApi.status()
    status.value = data.data
  } catch {
    toast.add({ severity: 'error', summary: 'Error', detail: 'Failed to load backup status', life: 3000 })
  } finally {
    statusLoading.value = false
  }
}

// ── History ───────────────────────────────────────────────────────────────────

const history        = ref<BackupRecordResponse[]>([])
const historyTotal   = ref(0)
const historyLoading = ref(false)

async function loadHistory(page = 0) {
  historyLoading.value = true
  try {
    const { data } = await backupApi.history({ page, size: 20 })
    history.value      = data.data.content
    historyTotal.value = data.data.totalElements
  } catch {
    toast.add({ severity: 'error', summary: 'Error', detail: 'Failed to load backup history', life: 3000 })
  } finally {
    historyLoading.value = false
  }
}

// ── Register ──────────────────────────────────────────────────────────────────

const showForm = ref(false)
const saving   = ref(false)

const form = reactive({
  backupType:    '' as BackupType,
  status:        'SUCCESS' as BackupStatus,
  startedAt:     '',
  completedAt:   '',
  sizeBytes:     null as number | null,
  checksum:      '',
  notes:         ''
})

async function doRegister() {
  if (!form.backupType || !form.startedAt) return
  saving.value = true
  try {
    await backupApi.record({
      backupType: form.backupType,
      status:     form.status,
      startedAt:  form.startedAt,
      completedAt: form.completedAt || undefined,
      sizeBytes:  form.sizeBytes ?? undefined,
      checksum:   form.checksum || undefined,
      notes:      form.notes || undefined
    })
    showForm.value = false
    toast.add({ severity: 'success', summary: 'Registered', detail: 'Backup record saved.', life: 3000 })
    await Promise.all([loadStatus(), loadHistory(0)])
  } catch (e: any) {
    toast.add({ severity: 'error', summary: 'Error', detail: e.response?.data?.message ?? 'Register failed', life: 4000 })
  } finally {
    saving.value = false
  }
}

onMounted(() => { loadStatus(); loadHistory(0) })

// ── Helpers ───────────────────────────────────────────────────────────────────

const backupTypeOptions = [
  { label: 'DB Full',       value: 'DB_FULL'       },
  { label: 'DB WAL',        value: 'DB_WAL'        },
  { label: 'File Storage',  value: 'FILE_STORAGE'  }
]
const backupStatusOptions = [
  { label: 'Success',     value: 'SUCCESS'     },
  { label: 'Failed',      value: 'FAILED'      },
  { label: 'In Progress', value: 'IN_PROGRESS' }
]

function typeLabel(t: BackupType) {
  return { DB_FULL: 'DB Full', DB_WAL: 'DB WAL', FILE_STORAGE: 'File Storage' }[t] ?? t
}
function typeIcon(t: BackupType) {
  return { DB_FULL: 'pi-database text-blue-500', DB_WAL: 'pi-server text-indigo-500', FILE_STORAGE: 'pi-folder text-amber-500' }[t] ?? 'pi-save'
}
function typeIconBg(t: BackupType) {
  return { DB_FULL: 'bg-blue-50', DB_WAL: 'bg-indigo-50', FILE_STORAGE: 'bg-amber-50' }[t] ?? 'bg-slate-50'
}

function statusBadge(s?: BackupStatus | null) {
  if (!s) return 'text-slate-400 bg-slate-100'
  return { SUCCESS: 'bg-emerald-100 text-emerald-700', FAILED: 'bg-red-100 text-red-700', IN_PROGRESS: 'bg-blue-100 text-blue-700' }[s] ?? 'bg-slate-100 text-slate-600'
}

function tagSeverity(s: BackupStatus) {
  return { SUCCESS: 'success', FAILED: 'danger', IN_PROGRESS: 'info' }[s] ?? 'secondary'
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' })
}

function fmtAge(iso: string) {
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60_000)
  if (min < 60)  return `${min}m ago`
  const h = Math.floor(min / 60)
  if (h < 24)    return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}

function fmtMinutes(min: number) {
  if (min < 60)  return `${min}m`
  const h = Math.floor(min / 60)
  if (h < 24)    return `${h}h`
  return `${Math.floor(h / 24)}d`
}

function fmtBytes(b: number) {
  if (b < 1024)        return b + ' B'
  if (b < 1024 ** 2)   return (b / 1024).toFixed(1) + ' KB'
  if (b < 1024 ** 3)   return (b / 1024 ** 2).toFixed(1) + ' MB'
  return (b / 1024 ** 3).toFixed(2) + ' GB'
}
</script>
