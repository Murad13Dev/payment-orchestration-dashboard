<template>
  <div>
    <!-- Loading / Error states -->
    <div v-if="loading" class="flex justify-center py-20">
      <ProgressSpinner />
    </div>

    <div v-else-if="error" class="bg-red-50 border border-red-200 rounded-xl p-8 text-center">
      <i class="pi pi-exclamation-circle text-3xl text-red-400 mb-3 block" />
      <p class="font-semibold text-red-700">{{ error }}</p>
      <Button class="mt-4" label="Back" icon="pi pi-arrow-left" text @click="router.back()" />
    </div>

    <div v-else-if="inv">

      <!-- ── Page Header ──────────────────────────────────────────────────── -->
      <div class="flex items-center gap-3 mb-5">
        <button @click="router.back()"
                class="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 transition-colors">
          <i class="pi pi-arrow-left text-sm" />
        </button>
        <div class="flex-1 min-w-0">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="font-bold text-slate-800 text-lg">Investigation</span>
            <span :class="['px-2.5 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5',
                            statusCls(inv.payment.status)]">
              <span class="w-1.5 h-1.5 rounded-full bg-current opacity-70" />
              {{ inv.payment.status.replace(/_/g, ' ') }}
            </span>
          </div>
          <p class="text-slate-500 text-sm mt-0.5">
            Order: <code class="font-mono">{{ inv.payment.merchantOrderId }}</code>
            · {{ inv.payment.shopName }}
          </p>
        </div>
      </div>

      <!-- ── Support Info Bar (copyable IDs) ─────────────────────────────── -->
      <div class="bg-blue-50 border border-blue-100 rounded-xl px-4 py-3 mb-5 flex flex-wrap items-center gap-4 text-xs">
        <div class="flex items-center gap-2">
          <span class="text-blue-600 font-medium">Payment ID</span>
          <code class="font-mono text-slate-700 bg-white px-2 py-0.5 rounded border border-blue-100">
            {{ inv.support.paymentIdCopyable }}
          </code>
          <Button icon="pi pi-copy" size="small" text rounded
                  class="!h-6 !w-6" v-tooltip="'Copy'"
                  @click="copy(inv.support.paymentIdCopyable, 'Payment ID')" />
        </div>
        <div class="flex items-center gap-2">
          <span class="text-blue-600 font-medium">Shop ID</span>
          <code class="font-mono text-slate-700 bg-white px-2 py-0.5 rounded border border-blue-100">
            {{ inv.support.shopIdCopyable }}
          </code>
          <Button icon="pi pi-copy" size="small" text rounded
                  class="!h-6 !w-6" v-tooltip="'Copy'"
                  @click="copy(inv.support.shopIdCopyable, 'Shop ID')" />
        </div>
        <span class="text-slate-400">|</span>
        <span class="text-slate-500 italic">{{ inv.support.logCorrelationHint }}</span>
      </div>

      <!-- ── Main Grid ────────────────────────────────────────────────────── -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">

        <!-- ── Left: Summary cards ───────────────────────────────────────── -->
        <div class="space-y-4">

          <!-- Payment summary -->
          <div class="bg-white rounded-xl border border-slate-200 p-4">
            <h3 class="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Payment</h3>
            <div class="space-y-2 text-sm">
              <Row label="Amount"   :value="fmt(inv.payment.amount, inv.payment.currency)" mono />
              <Row label="Type"     :value="inv.payment.type ?? '—'" />
              <Row label="Method"   :value="inv.payment.paymentMethod ?? '—'" />
              <Row label="Risk"     :value="inv.payment.riskDecision ?? 'ALLOW'" />
              <Row label="Created"  :value="fmtDate(inv.payment.createdAt)" />
              <Row label="Updated"  :value="fmtDate(inv.payment.updatedAt)" />
            </div>
          </div>

          <!-- Customer info -->
          <div class="bg-white rounded-xl border border-slate-200 p-4">
            <h3 class="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Customer</h3>
            <div class="space-y-2 text-sm">
              <Row label="Country" :value="inv.customer.customerCountry ?? '—'" />
              <Row label="IP" :value="inv.customer.customerIp ?? '—'" mono />
            </div>
          </div>

          <!-- Connector info (if present) -->
          <div v-if="inv.connector" class="bg-white rounded-xl border border-slate-200 p-4">
            <h3 class="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Selected Connector</h3>
            <div class="space-y-2 text-sm">
              <Row label="Provider"    :value="inv.connector.providerCode ?? '—'" mono />
              <Row label="Connector"   :value="shortId(inv.connector.connectorId)" mono />
              <Row label="Terminal"    :value="shortId(inv.connector.terminalId)" mono />
            </div>
          </div>

          <!-- Fees -->
          <div v-if="inv.fees" class="bg-white rounded-xl border border-slate-200 p-4">
            <h3 class="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Fees</h3>
            <div class="space-y-2 text-sm">
              <Row label="Gross"    :value="fmt(inv.fees.grossAmount, inv.fees.currency)" mono />
              <Row label="Fee"      :value="'−' + fmt(inv.fees.feeAmount, inv.fees.currency)" mono />
              <Row label="Net"      :value="fmt(inv.fees.netAmount, inv.fees.currency)" mono />
              <Row v-if="inv.fees.feePercent" label="Rate" :value="inv.fees.feePercent + '%'" />
            </div>
          </div>
        </div>

        <!-- ── Right: Timeline + Tabs ────────────────────────────────────── -->
        <div class="lg:col-span-2 space-y-5">

          <!-- Timeline -->
          <div class="bg-white rounded-xl border border-slate-200 p-4">
            <h3 class="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">
              Timeline
              <span class="ml-1 text-slate-300 font-normal">({{ inv.timeline.length }} events)</span>
            </h3>

            <div v-if="inv.timeline.length" class="relative">
              <!-- vertical line -->
              <div class="absolute left-4 top-2 bottom-2 w-px bg-slate-200" />

              <div
                v-for="(entry, i) in inv.timeline"
                :key="i"
                class="relative flex items-start gap-3 mb-3 last:mb-0"
              >
                <!-- Icon -->
                <div :class="['flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center z-10 shadow-sm border-2 border-white',
                               timelineIconBg(entry.type)]">
                  <i :class="['text-xs', timelineIcon(entry.type)]" />
                </div>

                <!-- Content -->
                <div class="flex-1 min-w-0 pt-1">
                  <p class="text-xs font-medium text-slate-700 leading-tight">{{ entry.description }}</p>
                  <div class="flex items-center gap-2 mt-0.5">
                    <span class="text-xs text-slate-400">{{ fmtDate(entry.timestamp) }}</span>
                    <span class="text-xs text-slate-300">·</span>
                    <span class="text-xs text-slate-400">{{ entry.actor }}</span>
                  </div>
                </div>
              </div>
            </div>

            <div v-else class="py-6 text-center text-slate-400 text-sm">No timeline events</div>
          </div>

          <!-- Attempts / Webhooks / Refunds tabs -->
          <div class="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <Tabs v-model:value="activeTab">
              <TabList class="border-b border-slate-100">
                <Tab value="attempts">
                  Attempts <span class="text-xs text-slate-400 ml-1">{{ inv.attempts.length }}</span>
                </Tab>
                <Tab value="webhooks">
                  Webhooks <span class="text-xs text-slate-400 ml-1">{{ inv.webhooks.length }}</span>
                </Tab>
                <Tab value="refunds">
                  Refunds <span class="text-xs text-slate-400 ml-1">{{ inv.refunds.length }}</span>
                </Tab>
              </TabList>

              <TabPanels class="p-0">

                <!-- Attempts -->
                <TabPanel value="attempts" class="p-3">
                  <div v-if="!inv.attempts.length" class="py-8 text-center text-slate-400 text-sm">No attempts</div>
                  <div v-for="a in inv.attempts" :key="a.id"
                       class="border border-slate-100 rounded-lg p-3 mb-2 last:mb-0 text-xs">
                    <div class="flex items-center gap-2 mb-2">
                      <span class="font-mono font-bold text-slate-500">#{{ a.attemptNumber }}</span>
                      <span class="font-semibold text-slate-700">{{ a.providerCode }}</span>
                      <span :class="['px-2 py-0.5 rounded-full text-xs font-semibold', attemptCls(a.status)]">
                        {{ a.status }}
                      </span>
                      <span v-if="a.providerPaymentRef"
                            class="ml-auto font-mono text-slate-400 text-xs">
                        {{ a.providerPaymentRef }}
                      </span>
                    </div>

                    <!-- Safe error info (always visible) -->
                    <div v-if="a.normalizedErrorCode" class="flex items-center gap-2 mb-1">
                      <span class="text-slate-400">Error:</span>
                      <code class="bg-red-50 text-red-600 px-1.5 py-0.5 rounded">{{ a.normalizedErrorCode }}</code>
                      <span v-if="a.customerMessage" class="text-slate-500">— {{ a.customerMessage }}</span>
                    </div>

                    <!-- Raw details (only if backend returns them — OPERATIONS_ADMIN+) -->
                    <div v-if="a.providerStatus || a.errorCode" class="mt-1 space-y-0.5">
                      <div v-if="a.providerStatus" class="text-slate-400">
                        Provider status: <code class="bg-slate-50 px-1 rounded">{{ a.providerStatus }}</code>
                      </div>
                      <div v-if="a.errorCode" class="text-slate-400">
                        Raw error: <code class="bg-slate-50 px-1 rounded">{{ a.errorCode }}</code>
                        <span v-if="a.errorMessage"> — {{ a.errorMessage }}</span>
                      </div>
                    </div>

                    <div v-if="a.rawResponse" class="mt-2">
                      <details class="text-slate-400">
                        <summary class="cursor-pointer hover:text-slate-600">Raw provider response</summary>
                        <pre class="mt-1 p-2 bg-slate-50 rounded text-xs overflow-x-auto text-slate-600 max-h-32">{{ prettyJson(a.rawResponse) }}</pre>
                      </details>
                    </div>

                    <div class="flex gap-4 text-slate-400 mt-1.5">
                      <span v-if="a.startedAt">Started: {{ fmtDate(a.startedAt) }}</span>
                      <span v-if="a.endedAt">Ended: {{ fmtDate(a.endedAt) }}</span>
                    </div>
                  </div>
                </TabPanel>

                <!-- Webhooks -->
                <TabPanel value="webhooks" class="p-3">
                  <div v-if="!inv.webhooks.length" class="py-8 text-center text-slate-400 text-sm">No webhooks</div>
                  <div v-for="w in inv.webhooks" :key="w.id"
                       class="border border-slate-100 rounded-lg p-3 mb-2 last:mb-0 text-xs flex items-center gap-3">
                    <code class="bg-slate-100 px-2 py-0.5 rounded text-slate-600 text-xs">{{ w.eventType }}</code>
                    <span :class="['px-2 py-0.5 rounded-full font-semibold',
                                   w.status === 'SENT' ? 'bg-emerald-100 text-emerald-700' :
                                   w.status === 'DEAD_LETTER' ? 'bg-red-100 text-red-700' :
                                   'bg-amber-100 text-amber-700']">
                      {{ w.status }}
                    </span>
                    <span class="text-slate-400">{{ w.attemptCount }}/{{ w.maxAttempts }} attempts</span>
                    <span v-if="w.responseStatus"
                          :class="['font-mono', w.responseStatus < 300 ? 'text-green-600' : 'text-red-600']">
                      HTTP {{ w.responseStatus }}
                    </span>
                    <span v-if="w.lastAttemptAt" class="ml-auto text-slate-400">
                      {{ fmtDate(w.lastAttemptAt) }}
                    </span>
                  </div>
                </TabPanel>

                <!-- Refunds -->
                <TabPanel value="refunds" class="p-3">
                  <div v-if="!inv.refunds.length" class="py-8 text-center text-slate-400 text-sm">No refunds</div>
                  <div v-for="r in inv.refunds" :key="r.id"
                       class="border border-slate-100 rounded-lg p-3 mb-2 last:mb-0 text-xs flex items-center gap-3">
                    <span class="font-mono font-bold text-slate-700">
                      {{ fmt(r.amount, r.currency) }}
                    </span>
                    <span :class="['px-2 py-0.5 rounded-full font-semibold',
                                   r.status === 'SUCCEEDED' ? 'bg-emerald-100 text-emerald-700' :
                                   r.status === 'FAILED'    ? 'bg-red-100 text-red-700' :
                                                              'bg-amber-100 text-amber-700']">
                      {{ r.status }}
                    </span>
                    <span v-if="r.reason" class="text-slate-500">{{ r.reason }}</span>
                    <span class="ml-auto text-slate-400">{{ fmtDate(r.createdAt) }}</span>
                  </div>
                </TabPanel>

              </TabPanels>
            </Tabs>
          </div>

        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, defineComponent, h } from 'vue'
import { useRoute, useRouter }  from 'vue-router'
import { useToast }             from 'primevue/usetoast'
import { paymentApi }           from '@/api/payments'
import type { PaymentInvestigationResponse } from '@/types'

import ProgressSpinner from 'primevue/progressspinner'
import Button          from 'primevue/button'
import Tabs            from 'primevue/tabs'
import TabList         from 'primevue/tablist'
import Tab             from 'primevue/tab'
import TabPanels       from 'primevue/tabpanels'
import TabPanel        from 'primevue/tabpanel'

const route  = useRoute()
const router = useRouter()
const toast  = useToast()

const id        = route.params.id as string
const loading   = ref(true)
const error     = ref<string | null>(null)
const inv       = ref<PaymentInvestigationResponse | null>(null)
const activeTab = ref('attempts')

onMounted(async () => {
  try {
    const { data } = await paymentApi.investigation(id)
    inv.value = data.data
  } catch (e: any) {
    error.value = e.response?.data?.message ?? 'Failed to load investigation data'
  } finally {
    loading.value = false
  }
})

// ── Copy utility ──────────────────────────────────────────────────────────────

async function copy(text: string, label: string) {
  await navigator.clipboard.writeText(text)
  toast.add({ severity: 'success', summary: 'Copied', detail: `${label} copied to clipboard`, life: 2000 })
}

// ── Timeline helpers ──────────────────────────────────────────────────────────

function timelineIcon(type: string) {
  if (type.includes('ATTEMPT_STARTED'))    return 'pi pi-bolt text-slate-500'
  if (type.includes('ATTEMPT_COMPLETED'))  return 'pi pi-check text-white'
  if (type.includes('WEBHOOK_SENT'))       return 'pi pi-send text-white'
  if (type.includes('WEBHOOK'))            return 'pi pi-exclamation text-white'
  if (type.includes('REFUND'))             return 'pi pi-replay text-white'
  return 'pi pi-circle-fill text-white'
}

function timelineIconBg(type: string) {
  if (type.includes('ATTEMPT_STARTED'))    return 'bg-slate-200'
  if (type.includes('SUCCEEDED'))         return 'bg-emerald-500'
  if (type.includes('FAILED') || type.includes('DECLINED')) return 'bg-red-400'
  if (type.includes('WEBHOOK_SENT'))       return 'bg-blue-400'
  if (type.includes('WEBHOOK'))            return 'bg-amber-400'
  if (type.includes('REFUND'))             return 'bg-violet-400'
  return 'bg-slate-400'
}

// ── Status helpers ────────────────────────────────────────────────────────────

function statusCls(s: string) {
  const m: Record<string, string> = {
    SUCCEEDED: 'bg-emerald-100 text-emerald-700', FAILED: 'bg-red-100 text-red-700',
    DECLINED:  'bg-red-100 text-red-600',          IN_PROGRESS: 'bg-blue-100 text-blue-700',
    PENDING:   'bg-amber-100 text-amber-700',       CREATED: 'bg-slate-100 text-slate-600',
    REFUNDED:  'bg-violet-100 text-violet-700',     PARTIALLY_REFUNDED: 'bg-violet-100 text-violet-600'
  }
  return m[s] ?? 'bg-slate-100 text-slate-600'
}

function attemptCls(s: string) {
  const m: Record<string, string> = {
    SUCCEEDED: 'bg-emerald-100 text-emerald-700', FAILED: 'bg-red-100 text-red-700',
    DECLINED:  'bg-red-100 text-red-600',          PROCESSING: 'bg-blue-100 text-blue-700',
    ERROR:     'bg-orange-100 text-orange-700',    TIMEOUT: 'bg-amber-100 text-amber-700',
    PENDING:   'bg-slate-100 text-slate-600'
  }
  return m[s] ?? 'bg-slate-100 text-slate-600'
}

// ── Formatters ────────────────────────────────────────────────────────────────

function fmt(amount: number, currency = 'USD') {
  return (amount / 100).toLocaleString('en-US', { minimumFractionDigits: 2 }) + ' ' + currency
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' })
}

function shortId(id?: string) {
  return id ? id.substring(0, 8) + '…' : '—'
}

function prettyJson(raw: string) {
  try { return JSON.stringify(JSON.parse(raw), null, 2) }
  catch { return raw }
}

// ── Inline Row component ──────────────────────────────────────────────────────

const Row = defineComponent({
  props: ['label', 'value', 'mono'],
  template: `
    <div class="flex justify-between items-center py-1 border-b border-slate-50 last:border-0">
      <span class="text-slate-400 text-xs">{{ label }}</span>
      <span :class="['text-xs font-medium text-slate-700', mono ? 'font-mono' : '']">{{ value }}</span>
    </div>
  `
})
</script>
