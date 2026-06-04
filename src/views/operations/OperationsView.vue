<template>
  <div>
    <!-- ── Header ──────────────────────────────────────────────────────────── -->
    <div class="mb-6">
      <h1 class="text-2xl font-bold text-slate-800">Manual Operations</h1>
      <p class="text-slate-500 text-sm mt-0.5">
        Investigate and resolve stuck payments, failed webhooks and failed refunds
      </p>
    </div>

    <!-- ── Tabs ───────────────────────────────────────────────────────────── -->
    <TabView v-model:activeIndex="activeTab">

      <!-- ────────────────── TAB 1: Stuck Payments ──────────────────────── -->
      <TabPanel>
        <template #header>
          <span class="flex items-center gap-2">
            <i class="pi pi-clock" />
            Stuck Payments
            <Badge v-if="stuckTotal > 0" :value="stuckTotal" severity="danger" />
          </span>
        </template>

        <div class="flex items-center justify-between mb-4">
          <p class="text-sm text-slate-500">
            Payments in <code class="bg-slate-100 px-1 rounded">IN_PROGRESS</code> longer than the timeout period.
          </p>
          <Button icon="pi pi-refresh" text label="Refresh" @click="loadStuck" />
        </div>

        <div class="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <DataTable :value="stuckItems" :loading="stuckLoading" :rows="pageSize"
                     :total-records="stuckTotal" lazy paginator @page="e => loadStuck(e.page)">
            <Column field="id" header="Payment ID" style="width:120px">
              <template #body="{ data }">
                <span class="text-xs font-mono text-slate-500">{{ data.id.substring(0, 8) }}…</span>
              </template>
            </Column>
            <Column field="merchantOrderId" header="Order ID" style="min-width:140px" />
            <Column field="shopName" header="Shop" />
            <Column header="Amount" style="width:120px">
              <template #body="{ data }">
                <span class="font-semibold text-slate-800">
                  {{ (data.amount / 100).toFixed(2) }} {{ data.currency }}
                </span>
              </template>
            </Column>
            <Column field="updatedAt" header="Stuck Since" style="width:160px">
              <template #body="{ data }">
                <span class="text-xs text-red-500 font-medium">{{ fmtAge(data.updatedAt) }}</span>
              </template>
            </Column>
            <Column header="Actions" style="width:220px">
              <template #body="{ data }">
                <div class="flex gap-1.5">
                  <Button
                    label="Refresh Status"
                    icon="pi pi-sync"
                    size="small" text
                    v-if="can('PAYMENT_MANAGE')"
                    :loading="actionId === data.id + ':refresh'"
                    @click="openNote(data.id, 'refresh')"
                  />
                  <Button
                    label="Force Fail"
                    icon="pi pi-times-circle"
                    size="small" severity="danger" text
                    v-if="can('PAYMENT_MANAGE')"
                    :loading="actionId === data.id + ':fail'"
                    @click="openNote(data.id, 'fail')"
                  />
                </div>
              </template>
            </Column>
            <template #empty>
              <div class="text-center py-10">
                <i class="pi pi-check-circle text-green-400 text-3xl" />
                <p class="text-slate-500 mt-2 text-sm">No stuck payments — all clear!</p>
              </div>
            </template>
          </DataTable>
        </div>
      </TabPanel>

      <!-- ────────────────── TAB 2: Failed Webhooks ─────────────────────── -->
      <TabPanel>
        <template #header>
          <span class="flex items-center gap-2">
            <i class="pi pi-send" />
            Failed Webhooks
            <Badge v-if="webhookTotal > 0" :value="webhookTotal" severity="warn" />
          </span>
        </template>

        <div class="flex items-center justify-between mb-4">
          <p class="text-sm text-slate-500">
            <Tag value="FAILED" severity="warn" class="mr-1" />
            and
            <Tag value="DEAD_LETTER" severity="danger" class="ml-1 mr-1" />
            webhook delivery events. Use Resend to retry.
          </p>
          <Button icon="pi pi-refresh" text label="Refresh" @click="loadWebhooks" />
        </div>

        <div class="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <DataTable :value="webhookItems" :loading="webhookLoading" :rows="pageSize"
                     :total-records="webhookTotal" lazy paginator @page="e => loadWebhooks(e.page)">
            <Column header="Payment ID" style="width:110px">
              <template #body="{ data }">
                <span class="text-xs font-mono text-slate-500">{{ data.paymentId.substring(0, 8) }}…</span>
              </template>
            </Column>
            <Column field="eventType" header="Event" style="width:180px">
              <template #body="{ data }">
                <code class="text-xs bg-slate-100 px-1.5 py-0.5 rounded">{{ data.eventType }}</code>
              </template>
            </Column>
            <Column header="Status" style="width:110px">
              <template #body="{ data }">
                <Tag :value="data.status"
                     :severity="data.status === 'DEAD_LETTER' ? 'danger' : 'warn'" />
              </template>
            </Column>
            <Column header="Attempts" style="width:100px">
              <template #body="{ data }">
                <span class="text-sm">{{ data.attemptCount }}/{{ data.maxAttempts }}</span>
              </template>
            </Column>
            <Column header="Response" style="width:100px">
              <template #body="{ data }">
                <span v-if="data.responseStatus"
                      :class="['text-sm font-medium', data.responseStatus < 300 ? 'text-green-600' : 'text-red-600']">
                  {{ data.responseStatus }}
                </span>
                <span v-else class="text-slate-400 text-xs">—</span>
              </template>
            </Column>
            <Column header="Last Attempt" style="width:150px">
              <template #body="{ data }">
                <span class="text-xs text-slate-500">{{ data.lastAttemptAt ? fmtDate(data.lastAttemptAt) : '—' }}</span>
              </template>
            </Column>
            <Column header="URL" style="min-width:160px">
              <template #body="{ data }">
                <span class="text-xs text-slate-500 truncate block max-w-[200px]"
                      v-tooltip="data.webhookUrl">
                  {{ data.webhookUrl }}
                </span>
              </template>
            </Column>
            <Column header="Actions" style="width:100px">
              <template #body="{ data }">
                <Button
                  label="Resend"
                  icon="pi pi-replay"
                  size="small" text
                  :loading="actionId === data.id + ':resend'"
                  @click="doResend(data)"
                />
              </template>
            </Column>
            <template #empty>
              <div class="text-center py-10">
                <i class="pi pi-check-circle text-green-400 text-3xl" />
                <p class="text-slate-500 mt-2 text-sm">No failed webhooks — delivery is healthy!</p>
              </div>
            </template>
          </DataTable>
        </div>
      </TabPanel>

      <!-- ────────────────── TAB 3: Failed Refunds ──────────────────────── -->
      <TabPanel>
        <template #header>
          <span class="flex items-center gap-2">
            <i class="pi pi-replay" />
            Failed Refunds
            <Badge v-if="refundTotal > 0" :value="refundTotal" severity="warn" />
          </span>
        </template>

        <div class="flex items-center justify-between mb-4">
          <p class="text-sm text-slate-500">
            Refunds in <code class="bg-slate-100 px-1 rounded">FAILED</code> or
            <code class="bg-slate-100 px-1 rounded">PENDING</code> status requiring manual review.
          </p>
          <Button icon="pi pi-refresh" text label="Refresh" @click="loadRefunds" />
        </div>

        <div class="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <DataTable :value="refundItems" :loading="refundLoading" :rows="pageSize"
                     :total-records="refundTotal" lazy paginator @page="e => loadRefunds(e.page)">
            <Column header="Refund ID" style="width:110px">
              <template #body="{ data }">
                <span class="text-xs font-mono text-slate-500">{{ data.refundId.substring(0, 8) }}…</span>
              </template>
            </Column>
            <Column header="Payment ID" style="width:110px">
              <template #body="{ data }">
                <span class="text-xs font-mono text-slate-400">{{ data.paymentId.substring(0, 8) }}…</span>
              </template>
            </Column>
            <Column header="Amount" style="width:130px">
              <template #body="{ data }">
                <span class="font-semibold text-slate-800">
                  {{ (data.amount / 100).toFixed(2) }} {{ data.currency }}
                </span>
              </template>
            </Column>
            <Column header="Status" style="width:100px">
              <template #body="{ data }">
                <Tag :value="data.status"
                     :severity="data.status === 'FAILED' ? 'danger' : 'warn'" />
              </template>
            </Column>
            <Column field="reason" header="Reason" />
            <Column field="createdAt" header="Created" style="width:150px">
              <template #body="{ data }">
                <span class="text-xs text-slate-500">{{ fmtDate(data.createdAt) }}</span>
              </template>
            </Column>
            <template #empty>
              <div class="text-center py-10">
                <i class="pi pi-check-circle text-green-400 text-3xl" />
                <p class="text-slate-500 mt-2 text-sm">No failed refunds</p>
              </div>
            </template>
          </DataTable>
        </div>
      </TabPanel>

    </TabView>

    <!-- ── Note dialog (Force Fail / Refresh Status) ──────────────────────── -->
    <Dialog
      v-model:visible="showNote"
      :header="noteAction === 'fail' ? 'Force Fail Payment' : 'Refresh Provider Status'"
      :modal="true"
      :style="{ width: '440px' }"
    >
      <div class="pt-2 flex flex-col gap-4">
        <Message
          v-if="noteAction === 'fail'"
          severity="warn"
          :closable="false"
        >
          This will transition the payment to <strong>FAILED</strong>.
          The action is audited and cannot be undone.
        </Message>
        <Message
          v-else
          severity="info"
          :closable="false"
        >
          Queries the payment provider for the current status of this payment.
          If the provider confirms success, the payment will be updated accordingly.
        </Message>

        <div class="flex flex-col gap-1.5">
          <label class="text-sm font-medium text-slate-700">
            Reason / Note <span class="text-red-500">*</span>
          </label>
          <Textarea
            v-model="noteText"
            rows="3"
            :placeholder="noteAction === 'fail'
              ? 'E.g. Provider confirmed payment was not processed — safe to fail.'
              : 'E.g. Provider support confirmed payment expired — refreshing status.'"
            class="w-full resize-none"
            :class="{ 'p-invalid': noteTouched && noteText.trim().length < 5 }"
          />
          <small v-if="noteTouched && noteText.trim().length < 5" class="text-red-500">
            Note must be at least 5 characters.
          </small>
        </div>

        <div class="flex justify-end gap-2">
          <Button label="Cancel" severity="secondary" text @click="showNote = false" />
          <Button
            :label="noteAction === 'fail' ? 'Force Fail' : 'Refresh Status'"
            :severity="noteAction === 'fail' ? 'danger' : 'primary'"
            :loading="noteLoading"
            @click="submitNote"
          />
        </div>
      </div>
    </Dialog>

    <!-- ── Refresh result dialog ──────────────────────────────────────────── -->
    <Dialog
      v-model:visible="showRefreshResult"
      header="Provider Status Result"
      :modal="true"
      :style="{ width: '420px' }"
    >
      <div class="pt-2 flex flex-col gap-3" v-if="refreshResult">
        <div class="flex items-center gap-3">
          <i :class="['pi text-2xl', refreshResult.providerQueried ? 'pi-check-circle text-green-500' : 'pi-info-circle text-blue-400']" />
          <div>
            <p class="font-semibold text-slate-800">{{ refreshResult.message }}</p>
            <p class="text-sm text-slate-500 mt-0.5">
              Payment status: <strong>{{ refreshResult.status }}</strong>
              <span v-if="refreshResult.providerStatus">
                · Provider: <code class="bg-slate-100 px-1 rounded text-xs">{{ refreshResult.providerStatus }}</code>
              </span>
            </p>
          </div>
        </div>
        <div class="flex justify-end">
          <Button label="Close" @click="showRefreshResult = false; loadStuck()" />
        </div>
      </div>
    </Dialog>

  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useToast }     from 'primevue/usetoast'
import { usePermission } from '@/composables/usePermission'
import { operationsApi } from '@/api/operations'
import type { PaymentResponse, WebhookEventResponse, RefundResponse, RefreshStatusResponse } from '@/types'

import TabView   from 'primevue/tabview'
import TabPanel  from 'primevue/tabpanel'
import DataTable from 'primevue/datatable'
import Column    from 'primevue/column'
import Button    from 'primevue/button'
import Badge     from 'primevue/badge'
import Tag       from 'primevue/tag'
import Dialog    from 'primevue/dialog'
import Textarea  from 'primevue/textarea'
import Message   from 'primevue/message'

const toast   = useToast()
const { can } = usePermission()

const activeTab = ref(0)
const pageSize  = ref(20)
const actionId  = ref('')

// ── Stuck Payments ────────────────────────────────────────────────────────────

const stuckItems   = ref<PaymentResponse[]>([])
const stuckTotal   = ref(0)
const stuckLoading = ref(false)

async function loadStuck(page = 0) {
  stuckLoading.value = true
  try {
    const { data } = await operationsApi.stuckPayments({ page, size: pageSize.value })
    stuckItems.value = data.data.content
    stuckTotal.value = data.data.totalElements
  } catch {
    toast.add({ severity: 'error', summary: 'Error', detail: 'Failed to load stuck payments', life: 3000 })
  } finally {
    stuckLoading.value = false
  }
}

// ── Failed Webhooks ───────────────────────────────────────────────────────────

const webhookItems   = ref<WebhookEventResponse[]>([])
const webhookTotal   = ref(0)
const webhookLoading = ref(false)

async function loadWebhooks(page = 0) {
  webhookLoading.value = true
  try {
    const { data } = await operationsApi.failedWebhooks({ page, size: pageSize.value })
    webhookItems.value = data.data.content
    webhookTotal.value = data.data.totalElements
  } catch {
    toast.add({ severity: 'error', summary: 'Error', detail: 'Failed to load webhook events', life: 3000 })
  } finally {
    webhookLoading.value = false
  }
}

async function doResend(event: WebhookEventResponse) {
  actionId.value = event.id + ':resend'
  try {
    await operationsApi.resendWebhook(event.id)
    toast.add({ severity: 'success', summary: 'Resent', detail: 'Webhook resend queued.', life: 3000 })
    await loadWebhooks()
  } catch (e: any) {
    toast.add({ severity: 'error', summary: 'Error', detail: e.response?.data?.message ?? 'Resend failed', life: 4000 })
  } finally {
    actionId.value = ''
  }
}

// ── Failed Refunds ────────────────────────────────────────────────────────────

const refundItems   = ref<RefundResponse[]>([])
const refundTotal   = ref(0)
const refundLoading = ref(false)

async function loadRefunds(page = 0) {
  refundLoading.value = true
  try {
    const { data } = await operationsApi.failedRefunds({ page, size: pageSize.value })
    refundItems.value = data.data.content
    refundTotal.value = data.data.totalElements
  } catch {
    toast.add({ severity: 'error', summary: 'Error', detail: 'Failed to load refunds', life: 3000 })
  } finally {
    refundLoading.value = false
  }
}

// ── Note dialog (Force Fail / Refresh Status) ─────────────────────────────────

const showNote     = ref(false)
const noteAction   = ref<'fail' | 'refresh'>('fail')
const notePaymentId = ref('')
const noteText     = ref('')
const noteTouched  = ref(false)
const noteLoading  = ref(false)

const showRefreshResult = ref(false)
const refreshResult     = ref<RefreshStatusResponse | null>(null)

function openNote(paymentId: string, action: 'fail' | 'refresh') {
  notePaymentId.value = paymentId
  noteAction.value    = action
  noteText.value      = ''
  noteTouched.value   = false
  showNote.value      = true
}

async function submitNote() {
  noteTouched.value = true
  if (noteText.value.trim().length < 5) return

  noteLoading.value = true
  try {
    if (noteAction.value === 'fail') {
      await operationsApi.forceFail(notePaymentId.value, noteText.value.trim())
      toast.add({ severity: 'success', summary: 'Force Failed', detail: 'Payment moved to FAILED state.', life: 3000 })
      showNote.value = false
      await loadStuck()
    } else {
      const { data } = await operationsApi.refreshStatus(notePaymentId.value, noteText.value.trim())
      refreshResult.value     = data.data
      showNote.value          = false
      showRefreshResult.value = true
    }
  } catch (e: any) {
    toast.add({ severity: 'error', summary: 'Error', detail: e.response?.data?.message ?? 'Action failed', life: 4000 })
  } finally {
    noteLoading.value = false
  }
}

// ── Init ──────────────────────────────────────────────────────────────────────

onMounted(() => {
  loadStuck()
  loadWebhooks()
  loadRefunds()
})

// ── Utils ─────────────────────────────────────────────────────────────────────

function fmtDate(iso: string) {
  return new Date(iso).toLocaleString('en-GB', {
    day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
  })
}

function fmtAge(iso: string) {
  const ms  = Date.now() - new Date(iso).getTime()
  const min = Math.floor(ms / 60_000)
  if (min < 60)  return `${min}m ago`
  const h = Math.floor(min / 60)
  if (h < 24)    return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}
</script>
