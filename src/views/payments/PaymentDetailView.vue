<template>
  <div v-if="loading" class="flex justify-center items-center py-24">
    <ProgressSpinner />
  </div>

  <div v-else-if="!inv" class="flex flex-col items-center justify-center py-24 text-slate-400">
    <i class="pi pi-exclamation-circle text-5xl mb-4 text-slate-300" />
    <p class="font-semibold text-lg">Payment not found</p>
    <Button class="mt-4" label="Back to payments" icon="pi pi-arrow-left" text @click="router.push('/payments')" />
  </div>

  <div v-else class="space-y-4">

    <!-- ── Header ──────────────────────────────────────────────────────────── -->
    <div class="flex items-center gap-3 flex-wrap">
      <Button icon="pi pi-arrow-left" text rounded @click="router.push('/payments')" class="flex-shrink-0" />

      <div class="flex items-center gap-2 min-w-0 flex-1 flex-wrap">
        <!-- Payment ID -->
        <code class="text-sm font-mono text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg hidden sm:block">
          {{ inv.payment.id }}
        </code>
        <code class="text-xs font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded sm:hidden">
          {{ inv.payment.id.substring(0, 12) }}…
        </code>

        <!-- Status badge -->
        <span :class="['flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold', statusCls(inv.payment.status)]">
          <span :class="['w-1.5 h-1.5 rounded-full', statusDot(inv.payment.status)]" />
          {{ inv.payment.status.replace(/_/g, ' ') }}
        </span>

        <!-- Amount -->
        <span class="text-xl font-bold text-slate-800">
          {{ fmt(inv.payment.amount, inv.payment.currency) }}
        </span>

        <!-- Breadcrumb: Shop -->
        <div class="flex items-center gap-1.5 text-sm text-slate-500">
          <span>·</span>
          <span class="font-medium text-slate-700">{{ inv.payment.shopName }}</span>
        </div>
      </div>

      <!-- Actions -->
      <div class="flex gap-2 flex-shrink-0">
        <Button label="Investigate" icon="pi pi-search" severity="secondary" size="small" outlined
                @click="router.push(`/payments/${id}/investigation`)" />
      </div>
    </div>

    <!-- ── Row 1: Payment Info + Financial Info ────────────────────────────── -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">

      <!-- Payment Information -->
      <div class="bg-white rounded-2xl border border-slate-200 p-5">
        <h3 class="text-sm font-bold text-slate-500 uppercase tracking-wider mb-4">Payment Information</h3>
        <div class="space-y-0">
          <InfoRow label="Status">
            <span :class="['px-2 py-0.5 rounded-full text-xs font-bold', statusCls(inv.payment.status)]">
              {{ inv.payment.status.replace(/_/g, ' ') }}
            </span>
          </InfoRow>
          <InfoRow label="Merchant ID" :value="inv.payment.shopId" mono />
          <InfoRow label="Order ID"    :value="inv.payment.merchantOrderId" mono />
          <InfoRow label="Created At"  :value="fmtDate(inv.payment.createdAt)" />
          <InfoRow label="Updated At"  :value="fmtDate(inv.payment.updatedAt)" />
          <InfoRow label="Amount"      :value="fmt(inv.payment.amount, inv.payment.currency)" mono />
          <InfoRow label="Type"        :value="inv.payment.type ?? '—'" />
          <InfoRow label="Method"      :value="inv.payment.paymentMethod ?? '—'" />
          <InfoRow label="Risk"        :value="inv.payment.riskDecision ?? 'ALLOW'">
            <span :class="['text-xs font-semibold px-2 py-0.5 rounded', riskCls(inv.payment.riskDecision)]">
              {{ inv.payment.riskDecision ?? 'ALLOW' }}
            </span>
          </InfoRow>

          <div class="border-t border-slate-100 my-2" />

          <InfoRow label="Customer Country" :value="inv.customer.customerCountry ?? '—'" />
          <InfoRow label="Customer IP"      :value="inv.customer.customerIp ?? '—'" mono />
        </div>
      </div>

      <!-- Financial Information -->
      <div class="space-y-4">

        <!-- Financial breakdown -->
        <div class="bg-white rounded-2xl border border-slate-200 p-5">
          <h3 class="text-sm font-bold text-slate-500 uppercase tracking-wider mb-4">Financial Information</h3>
          <div v-if="inv.fees" class="space-y-2.5">
            <div class="flex items-center justify-between py-2 border-b border-slate-50">
              <span class="text-slate-500 text-sm">Gross Amount</span>
              <span class="font-bold text-slate-800 font-mono">
                {{ fmt(inv.fees.grossAmount, inv.fees.currency) }}
              </span>
            </div>
            <div class="flex items-center justify-between py-2 border-b border-slate-50">
              <span class="text-slate-500 text-sm">Platform Fee</span>
              <span class="font-semibold text-red-500 font-mono">
                −{{ fmt(inv.fees.feeAmount, inv.fees.currency) }}
                <span v-if="inv.fees.feePercent" class="text-xs text-slate-400 ml-1">({{ inv.fees.feePercent }}%)</span>
              </span>
            </div>
            <div class="flex items-center justify-between py-2">
              <span class="text-slate-700 font-semibold text-sm">Net Amount</span>
              <span class="font-bold text-emerald-600 text-base font-mono">
                {{ fmt(inv.fees.netAmount, inv.fees.currency) }}
              </span>
            </div>
          </div>
          <div v-else class="py-6 text-center text-slate-400 text-sm">
            <i class="pi pi-info-circle block text-2xl mb-2 text-slate-200" />
            Fee data available after payment succeeds
          </div>
        </div>

        <!-- Refunds summary if any -->
        <div v-if="inv.refunds.length" class="bg-white rounded-2xl border border-slate-200 p-5">
          <h3 class="text-sm font-bold text-slate-500 uppercase tracking-wider mb-3">Refunds</h3>
          <div v-for="r in inv.refunds" :key="r.id"
               class="flex items-center justify-between py-2 border-b border-slate-50 last:border-0 text-sm">
            <div class="flex items-center gap-2">
              <span :class="['px-2 py-0.5 rounded-full text-xs font-semibold',
                r.status === 'SUCCEEDED' ? 'bg-emerald-100 text-emerald-700' :
                r.status === 'FAILED' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700']">
                {{ r.status }}
              </span>
              <span v-if="r.reason" class="text-slate-500 text-xs">{{ r.reason }}</span>
            </div>
            <span class="font-mono font-semibold text-slate-800">{{ fmt(r.amount, r.currency) }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- ── Row 2: Timeline + Selected Connector + Provider Response ────────── -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">

      <!-- Timeline -->
      <div class="bg-white rounded-2xl border border-slate-200 p-5">
        <div class="flex items-center justify-between mb-4">
          <h3 class="text-sm font-bold text-slate-500 uppercase tracking-wider">Timeline</h3>
          <span class="text-xs text-slate-400">{{ inv.timeline.length }} events</span>
        </div>

        <div v-if="inv.timeline.length" class="relative">
          <div class="absolute left-3.5 top-3 bottom-3 w-px bg-slate-100" />
          <div v-for="(e, i) in inv.timeline" :key="i" class="relative flex gap-3 mb-4 last:mb-0">
            <!-- Icon dot -->
            <div :class="['flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center z-10 border-2 border-white shadow-sm', timelineBg(e.type)]">
              <i :class="['text-white', timelineIcon(e.type)]" style="font-size:9px" />
            </div>
            <div class="flex-1 min-w-0 pt-0.5">
              <p class="text-xs font-medium text-slate-700 leading-snug">{{ e.description }}</p>
              <div class="flex items-center gap-2 mt-0.5">
                <span class="text-[10px] text-slate-400">{{ fmtDate(e.timestamp) }}</span>
                <span class="text-[10px] text-slate-300">·</span>
                <span class="text-[10px] text-slate-400">{{ e.actor }}</span>
              </div>
            </div>
          </div>
        </div>
        <div v-else class="py-8 text-center text-slate-400 text-sm">No events recorded</div>
      </div>

      <!-- Selected Connector -->
      <div class="bg-white rounded-2xl border border-slate-200 p-5">
        <h3 class="text-sm font-bold text-slate-500 uppercase tracking-wider mb-4">Selected Connector</h3>

        <div v-if="inv.connector">
          <!-- Provider badge -->
          <div class="flex items-center gap-3 p-3 bg-slate-50 rounded-xl mb-4">
            <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center flex-shrink-0">
              <i class="pi pi-server text-white text-sm" />
            </div>
            <div>
              <p class="font-bold text-slate-800">{{ inv.connector.providerCode }}</p>
              <p class="text-xs text-slate-400">Payment Provider</p>
            </div>
            <div class="ml-auto">
              <span class="text-xs bg-emerald-100 text-emerald-700 font-semibold px-2 py-0.5 rounded-full">ACTIVE</span>
            </div>
          </div>

          <div class="space-y-0">
            <InfoRow label="Provider"   :value="inv.connector.providerCode" mono />
            <InfoRow v-if="inv.connector.connectorId" label="Connector ID" :value="inv.connector.connectorId.substring(0,12) + '…'" mono />
            <InfoRow v-if="inv.connector.terminalId" label="Terminal ID"   :value="inv.connector.terminalId.substring(0,12) + '…'" mono />
          </div>

          <!-- Attempts summary for this connector -->
          <div v-if="succeededAttempt" class="mt-4 p-3 bg-emerald-50 rounded-xl border border-emerald-100">
            <p class="text-xs font-semibold text-emerald-700 mb-1">Payment Reference</p>
            <code class="text-xs text-emerald-600 break-all">{{ succeededAttempt.providerPaymentRef }}</code>
          </div>
        </div>

        <div v-else class="py-8 text-center text-slate-400 text-sm">
          <i class="pi pi-sitemap block text-2xl mb-2 text-slate-200" />
          No connector was selected for this payment
        </div>
      </div>

      <!-- Provider Response -->
      <div class="bg-white rounded-2xl border border-slate-200 p-5">
        <h3 class="text-sm font-bold text-slate-500 uppercase tracking-wider mb-4">Provider Response</h3>

        <div v-if="succeededAttempt || lastAttempt">
          <!-- Status summary -->
          <div class="flex items-center gap-2 mb-3">
            <span :class="['px-2.5 py-1 rounded-full text-xs font-bold', attemptCls(mainAttempt!.status)]">
              {{ mainAttempt!.status }}
            </span>
            <span v-if="mainAttempt!.normalizedErrorCode"
                  class="text-xs text-red-500 bg-red-50 px-2 py-0.5 rounded">
              {{ mainAttempt!.normalizedErrorCode }}
            </span>
          </div>

          <div class="space-y-0 mb-3">
            <InfoRow v-if="mainAttempt!.providerStatus"    label="Provider Status" :value="mainAttempt!.providerStatus" mono />
            <InfoRow v-if="mainAttempt!.providerPaymentRef" label="Ref ID"         :value="mainAttempt!.providerPaymentRef.substring(0,18) + '…'" mono />
            <InfoRow v-if="mainAttempt!.customerMessage"   label="Message"         :value="mainAttempt!.customerMessage" />
          </div>

          <!-- Raw response collapsible (OPERATIONS_ADMIN+) -->
          <div v-if="mainAttempt!.rawResponse">
            <details class="mt-2">
              <summary class="cursor-pointer text-xs text-slate-500 hover:text-slate-700 font-medium select-none">
                Raw Response ▾
              </summary>
              <pre class="mt-2 p-3 bg-slate-50 rounded-xl text-[10px] text-slate-600 overflow-x-auto max-h-40 leading-relaxed font-mono">{{ prettyJson(mainAttempt!.rawResponse) }}</pre>
            </details>
          </div>

          <!-- Error details -->
          <div v-if="mainAttempt!.errorCode" class="mt-3 p-3 bg-red-50 rounded-xl border border-red-100">
            <p class="text-xs font-semibold text-red-700 mb-1">Error Details</p>
            <code class="text-xs text-red-600">{{ mainAttempt!.errorCode }}</code>
            <p v-if="mainAttempt!.errorMessage" class="text-xs text-red-500 mt-1">{{ mainAttempt!.errorMessage }}</p>
          </div>
        </div>

        <div v-else class="py-8 text-center text-slate-400 text-sm">
          <i class="pi pi-inbox block text-2xl mb-2 text-slate-200" />
          No provider response available
        </div>
      </div>
    </div>

    <!-- ── Row 3: Attempts (if multiple) ────────────────────────────────────── -->
    <div v-if="inv.attempts.length > 1" class="bg-white rounded-2xl border border-slate-200 p-5">
      <h3 class="text-sm font-bold text-slate-500 uppercase tracking-wider mb-4">
        All Attempts
        <span class="text-slate-300 font-normal ml-1">({{ inv.attempts.length }})</span>
      </h3>
      <div class="space-y-2">
        <div v-for="a in inv.attempts" :key="a.id"
             class="flex items-center gap-3 p-3 rounded-xl border text-sm"
             :class="a.status === 'SUCCEEDED' ? 'border-emerald-200 bg-emerald-50/50' : 'border-slate-100 bg-slate-50/50'">
          <span class="font-mono text-slate-400 text-xs">#{{ a.attemptNumber }}</span>
          <span :class="['px-2 py-0.5 rounded-full text-xs font-bold', attemptCls(a.status)]">{{ a.status }}</span>
          <span class="text-slate-600 font-medium">{{ a.providerCode }}</span>
          <span v-if="a.normalizedErrorCode" class="text-xs text-red-500">{{ a.normalizedErrorCode }}</span>
          <span v-if="a.customerMessage"     class="text-xs text-slate-400">{{ a.customerMessage }}</span>
          <div class="ml-auto flex gap-4 text-xs text-slate-400">
            <span v-if="a.startedAt">{{ fmtDate(a.startedAt) }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- ── Row 4: Webhook deliveries ────────────────────────────────────────── -->
    <div v-if="inv.webhooks.length" class="bg-white rounded-2xl border border-slate-200 p-5">
      <h3 class="text-sm font-bold text-slate-500 uppercase tracking-wider mb-4">Webhook Deliveries</h3>
      <div class="space-y-2">
        <div v-for="w in inv.webhooks" :key="w.id"
             class="flex items-center gap-3 p-3 rounded-xl border border-slate-100 text-sm bg-slate-50/50">
          <code class="text-xs bg-slate-200 px-2 py-0.5 rounded font-mono">{{ w.eventType }}</code>
          <span :class="['px-2 py-0.5 rounded-full text-xs font-bold',
            w.status === 'SENT' ? 'bg-emerald-100 text-emerald-700' :
            w.status === 'DEAD_LETTER' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700']">
            {{ w.status }}
          </span>
          <span class="text-slate-400 text-xs">{{ w.attemptCount }}/{{ w.maxAttempts }} attempts</span>
          <span v-if="w.responseStatus"
                :class="['font-mono text-xs', w.responseStatus < 300 ? 'text-emerald-600' : 'text-red-500']">
            HTTP {{ w.responseStatus }}
          </span>
          <span v-if="w.lastAttemptAt" class="ml-auto text-xs text-slate-400">{{ fmtDate(w.lastAttemptAt) }}</span>
        </div>
      </div>
    </div>

  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, defineComponent, h } from 'vue'
import { useRoute, useRouter }   from 'vue-router'
import { paymentApi }            from '@/api/payments'
import type { PaymentInvestigationResponse, InvestigationAttemptSummary } from '@/types'
import ProgressSpinner from 'primevue/progressspinner'
import Button          from 'primevue/button'

const route  = useRoute()
const router = useRouter()
const id     = route.params.id as string

const loading = ref(true)
const inv     = ref<PaymentInvestigationResponse | null>(null)

onMounted(async () => {
  try {
    const { data } = await paymentApi.investigation(id)
    inv.value = data.data
  } catch { inv.value = null }
  finally  { loading.value = false }
})

// ── Derived data ──────────────────────────────────────────────────────────────

const succeededAttempt = computed<InvestigationAttemptSummary | undefined>(() =>
  inv.value?.attempts.find(a => a.status === 'SUCCEEDED'))

const lastAttempt = computed<InvestigationAttemptSummary | undefined>(() =>
  inv.value?.attempts.at(-1))

const mainAttempt = computed<InvestigationAttemptSummary | undefined>(() =>
  succeededAttempt.value ?? lastAttempt.value)

// ── Formatters ────────────────────────────────────────────────────────────────

function fmt(amount: number, currency = 'USD') {
  return (amount / 100).toLocaleString('en-US', { minimumFractionDigits: 2 }) + ' ' + currency
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' })
}

function prettyJson(raw: string) {
  try { return JSON.stringify(JSON.parse(raw), null, 2) } catch { return raw }
}

// ── Status helpers ────────────────────────────────────────────────────────────

function statusCls(s: string) {
  const m: Record<string, string> = {
    SUCCEEDED: 'bg-emerald-100 text-emerald-700', FAILED: 'bg-red-100 text-red-600',
    DECLINED: 'bg-red-50 text-red-500', IN_PROGRESS: 'bg-blue-100 text-blue-700',
    PENDING: 'bg-amber-100 text-amber-700', CREATED: 'bg-slate-100 text-slate-500',
    REFUNDED: 'bg-violet-100 text-violet-700', PARTIALLY_REFUNDED: 'bg-violet-50 text-violet-600',
    CANCELLED: 'bg-slate-100 text-slate-400', EXPIRED: 'bg-slate-100 text-slate-400'
  }
  return m[s] ?? 'bg-slate-100 text-slate-500'
}

function statusDot(s: string) {
  const m: Record<string, string> = {
    SUCCEEDED: 'bg-emerald-500', FAILED: 'bg-red-500', DECLINED: 'bg-red-400',
    IN_PROGRESS: 'bg-blue-500', PENDING: 'bg-amber-500', REFUNDED: 'bg-violet-500'
  }
  return m[s] ?? 'bg-slate-400'
}

function attemptCls(s: string) {
  const m: Record<string, string> = {
    SUCCEEDED: 'bg-emerald-100 text-emerald-700', FAILED: 'bg-red-100 text-red-600',
    DECLINED: 'bg-red-50 text-red-500', PROCESSING: 'bg-blue-100 text-blue-600',
    ERROR: 'bg-orange-100 text-orange-600', TIMEOUT: 'bg-amber-100 text-amber-600',
    PENDING: 'bg-slate-100 text-slate-500'
  }
  return m[s] ?? 'bg-slate-100 text-slate-500'
}

function riskCls(r?: string) {
  if (!r || r === 'ALLOW') return 'bg-emerald-100 text-emerald-700'
  if (r === 'REVIEW')       return 'bg-amber-100 text-amber-700'
  if (r === 'BLOCK')        return 'bg-red-100 text-red-600'
  return 'bg-slate-100 text-slate-500'
}

// ── Timeline helpers ──────────────────────────────────────────────────────────

function timelineBg(type: string) {
  if (type.includes('SUCCEEDED'))               return 'bg-emerald-500'
  if (type.includes('FAILED') || type.includes('DECLINED')) return 'bg-red-400'
  if (type.includes('ATTEMPT_STARTED'))         return 'bg-slate-400'
  if (type.includes('WEBHOOK_SENT'))            return 'bg-blue-400'
  if (type.includes('WEBHOOK'))                 return 'bg-amber-400'
  if (type.includes('REFUND'))                  return 'bg-violet-400'
  return 'bg-blue-500'
}

function timelineIcon(type: string) {
  if (type.includes('SUCCEEDED'))               return 'pi pi-check'
  if (type.includes('FAILED') || type.includes('DECLINED')) return 'pi pi-times'
  if (type.includes('ATTEMPT_STARTED'))         return 'pi pi-bolt'
  if (type.includes('WEBHOOK'))                 return 'pi pi-send'
  if (type.includes('REFUND'))                  return 'pi pi-replay'
  return 'pi pi-circle-fill'
}

// ── Inline InfoRow component ──────────────────────────────────────────────────

const InfoRow = defineComponent({
  props: ['label', 'value', 'mono'],
  setup(props, { slots }) {
    return () => h('div', { class: 'flex items-center justify-between py-2 border-b border-slate-50 last:border-0 gap-3' }, [
      h('span', { class: 'text-slate-400 text-xs flex-shrink-0' }, props.label),
      slots.default
        ? h('div', { class: 'flex items-center justify-end' }, slots.default())
        : h('span', { class: `text-xs font-medium text-slate-700 text-right truncate max-w-[200px] ${props.mono ? 'font-mono' : ''}` }, props.value ?? '—')
    ])
  }
})
</script>
