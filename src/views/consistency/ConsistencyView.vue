<template>
  <div>
    <div class="flex items-center justify-between mb-6">
      <div>
        <h1 class="text-2xl font-bold text-slate-800">Financial Consistency</h1>
        <p class="text-slate-500 text-sm mt-0.5">Daily checks: ledger integrity, settlement duplicates, negative balances</p>
      </div>
      <Button
        label="Run Check Now"
        icon="pi pi-play"
        :loading="running"
        @click="runCheck"
      />
    </div>

    <!-- ── Latest report summary ───────────────────────────────────────────── -->
    <div v-if="latest" :class="[
      'rounded-xl p-4 mb-6 border flex items-start gap-4',
      latest.status === 'CLEAN'
        ? 'bg-emerald-50 border-emerald-200'
        : latest.criticalCount > 0
          ? 'bg-red-50 border-red-200'
          : 'bg-amber-50 border-amber-200'
    ]">
      <i :class="[
        'pi text-2xl flex-shrink-0 mt-0.5',
        latest.status === 'CLEAN' ? 'pi-shield text-emerald-500' :
        latest.criticalCount > 0  ? 'pi-exclamation-triangle text-red-500' :
                                    'pi-exclamation-circle text-amber-500'
      ]" />
      <div class="flex-1">
        <div class="flex items-center gap-3 flex-wrap">
          <p :class="['font-bold text-base',
            latest.status === 'CLEAN' ? 'text-emerald-700' :
            latest.criticalCount > 0  ? 'text-red-700' : 'text-amber-700']">
            {{ latest.status === 'CLEAN' ? 'All checks passed — no issues' : latest.totalIssues + ' issue(s) found' }}
          </p>
          <span class="text-xs text-slate-400">Last run: {{ fmtDate(latest.runAt) }}</span>
          <span v-if="latest.durationMs" class="text-xs text-slate-400">{{ latest.durationMs }}ms</span>
        </div>
        <div v-if="latest.totalIssues > 0" class="flex gap-4 mt-2">
          <span v-if="latest.criticalCount" class="text-xs font-semibold text-red-600 bg-red-100 px-2 py-0.5 rounded-full">
            {{ latest.criticalCount }} CRITICAL
          </span>
          <span v-if="latest.warningCount" class="text-xs font-semibold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">
            {{ latest.warningCount }} WARNING
          </span>
          <span v-if="latest.infoCount" class="text-xs font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full">
            {{ latest.infoCount }} INFO
          </span>
        </div>
      </div>
      <Button
        label="View Issues"
        severity="secondary"
        size="small"
        v-if="latest.totalIssues > 0"
        @click="showIssues(latest)"
      />
    </div>

    <!-- ── Report history ──────────────────────────────────────────────────── -->
    <div class="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <div class="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
        <h3 class="font-semibold text-slate-700">Report History</h3>
        <Button icon="pi pi-refresh" text size="small" :loading="histLoading" @click="loadHistory(0)" />
      </div>
      <DataTable :value="reports" :loading="histLoading" :rows="20"
                 :total-records="histTotal" lazy paginator @page="e => loadHistory(e.page)">
        <Column field="runAt" header="Run At" style="width:165px">
          <template #body="{ data }">
            <span class="text-xs text-slate-600">{{ fmtDate(data.runAt) }}</span>
          </template>
        </Column>
        <Column header="Result" style="width:120px">
          <template #body="{ data }">
            <Tag :value="data.status" :severity="data.status === 'CLEAN' ? 'success' : 'danger'" />
          </template>
        </Column>
        <Column header="Critical" style="width:90px">
          <template #body="{ data }">
            <span :class="['text-sm font-semibold', data.criticalCount > 0 ? 'text-red-600' : 'text-slate-400']">
              {{ data.criticalCount }}
            </span>
          </template>
        </Column>
        <Column header="Warning" style="width:90px">
          <template #body="{ data }">
            <span :class="['text-sm', data.warningCount > 0 ? 'text-amber-600 font-semibold' : 'text-slate-400']">
              {{ data.warningCount }}
            </span>
          </template>
        </Column>
        <Column header="Total" style="width:80px">
          <template #body="{ data }">
            <span class="text-sm text-slate-600">{{ data.totalIssues }}</span>
          </template>
        </Column>
        <Column header="Duration" style="width:100px">
          <template #body="{ data }">
            <span class="text-xs text-slate-400">{{ data.durationMs ? data.durationMs + 'ms' : '—' }}</span>
          </template>
        </Column>
        <Column header="" style="width:80px">
          <template #body="{ data }">
            <Button
              v-if="data.totalIssues > 0"
              label="Issues"
              size="small" text
              @click="loadAndShowReport(data.id)"
            />
          </template>
        </Column>
        <template #empty>
          <div class="text-center py-10 text-slate-400 text-sm">
            No reports yet. Click "Run Check Now" to create the first report.
          </div>
        </template>
      </DataTable>
    </div>

    <!-- ── Issues detail dialog ────────────────────────────────────────────── -->
    <Dialog v-model:visible="showIssueDialog"
            :header="'Issues — ' + (selectedReport?.runAt ? fmtDate(selectedReport.runAt) : '')"
            :modal="true"
            :style="{ width: '700px', maxHeight: '80vh' }"
            :draggable="false">
      <div class="pt-2 space-y-2 overflow-y-auto max-h-[65vh]">
        <div
          v-for="issue in selectedReport?.issues"
          :key="issue.id"
          :class="[
            'p-3 rounded-xl border text-sm',
            issue.severity === 'CRITICAL' ? 'bg-red-50 border-red-200' :
            issue.severity === 'WARNING'  ? 'bg-amber-50 border-amber-200' :
                                            'bg-slate-50 border-slate-200'
          ]"
        >
          <div class="flex items-start gap-2.5">
            <span :class="[
              'flex-shrink-0 px-2 py-0.5 rounded text-xs font-bold mt-0.5',
              issue.severity === 'CRITICAL' ? 'bg-red-100 text-red-700' :
              issue.severity === 'WARNING'  ? 'bg-amber-100 text-amber-700' :
                                             'bg-slate-100 text-slate-600'
            ]">{{ issue.severity }}</span>
            <div class="flex-1 min-w-0">
              <p :class="[
                'font-semibold text-xs mb-1',
                issue.severity === 'CRITICAL' ? 'text-red-700' :
                issue.severity === 'WARNING'  ? 'text-amber-700' : 'text-slate-600'
              ]">{{ issue.issueType.replace(/_/g, ' ') }}</p>
              <p class="text-slate-700 text-xs leading-relaxed">{{ issue.description }}</p>
              <div v-if="issue.entityId" class="mt-1 flex items-center gap-2">
                <span class="text-slate-400 text-xs">{{ issue.entityType }}:</span>
                <code class="text-xs font-mono text-slate-600 bg-white px-1.5 py-0.5 rounded border border-slate-200">
                  {{ issue.entityId }}
                </code>
                <Button icon="pi pi-copy" text rounded size="small"
                        class="!h-5 !w-5" v-tooltip="'Copy ID'"
                        @click="copyId(issue.entityId!)" />
              </div>
            </div>
          </div>
        </div>

        <div v-if="!selectedReport?.issues?.length" class="py-8 text-center text-slate-400 text-sm">
          No issues in this report
        </div>
      </div>
    </Dialog>

  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useToast }       from 'primevue/usetoast'
import { consistencyApi } from '@/api/consistency'
import type { ConsistencyReportResponse } from '@/types'

import DataTable from 'primevue/datatable'
import Column    from 'primevue/column'
import Button    from 'primevue/button'
import Tag       from 'primevue/tag'
import Dialog    from 'primevue/dialog'

const toast = useToast()

const latest     = ref<ConsistencyReportResponse | null>(null)
const reports    = ref<ConsistencyReportResponse[]>([])
const histTotal  = ref(0)
const histLoading = ref(false)
const running    = ref(false)

const showIssueDialog = ref(false)
const selectedReport  = ref<ConsistencyReportResponse | null>(null)

async function loadLatest() {
  try {
    const { data } = await consistencyApi.latest()
    latest.value = data.data
  } catch { /* no report yet — fine */ }
}

async function loadHistory(page = 0) {
  histLoading.value = true
  try {
    const { data } = await consistencyApi.listReports({ page, size: 20 })
    reports.value  = data.data.content
    histTotal.value = data.data.totalElements
  } catch {
    toast.add({ severity: 'error', summary: 'Error', detail: 'Failed to load reports', life: 3000 })
  } finally {
    histLoading.value = false
  }
}

async function runCheck() {
  running.value = true
  try {
    const { data } = await consistencyApi.run()
    latest.value = data.data
    await loadHistory(0)
    const r = data.data
    toast.add({
      severity: r.status === 'CLEAN' ? 'success' : r.criticalCount > 0 ? 'error' : 'warn',
      summary:  r.status === 'CLEAN' ? 'All Clear' : r.totalIssues + ' Issue(s) Found',
      detail:   r.status === 'CLEAN'
        ? 'Financial consistency check passed.'
        : `${r.criticalCount} critical, ${r.warningCount} warning`,
      life: 5000
    })
  } catch (e: any) {
    toast.add({ severity: 'error', summary: 'Error', detail: e.response?.data?.message ?? 'Check failed', life: 4000 })
  } finally {
    running.value = false
  }
}

async function loadAndShowReport(id: string) {
  try {
    const { data } = await consistencyApi.getById(id)
    selectedReport.value  = data.data
    showIssueDialog.value = true
  } catch {
    toast.add({ severity: 'error', summary: 'Error', detail: 'Failed to load report', life: 3000 })
  }
}

function showIssues(report: ConsistencyReportResponse) {
  selectedReport.value  = report
  showIssueDialog.value = true
}

async function copyId(id: string) {
  await navigator.clipboard.writeText(id)
  toast.add({ severity: 'success', summary: 'Copied', life: 1500 })
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' })
}

onMounted(() => { loadLatest(); loadHistory(0) })
</script>
