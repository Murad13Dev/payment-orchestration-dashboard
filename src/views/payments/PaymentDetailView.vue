<template>
  <div v-if="loading" class="flex justify-center py-24">
    <ProgressSpinner />
  </div>

  <div v-else-if="!inv" class="flex flex-col items-center justify-center py-24 text-slate-400">
    <i class="pi pi-exclamation-circle text-5xl mb-4 text-slate-200"/>
    <p class="font-semibold text-lg text-slate-500">Payment not found</p>
    <Button class="mt-4" label="Back to payments" icon="pi pi-arrow-left" text
            @click="router.push('/payments')" />
  </div>

  <div v-else class="space-y-5">

    <!-- ── Header ─────────────────────────────────────────────────────────── -->
    <div class="bg-white rounded-2xl border border-slate-200 px-5 py-4">
      <div class="flex items-center gap-3 flex-wrap">
        <Button icon="pi pi-arrow-left" text rounded @click="router.push('/payments')" class="flex-shrink-0" />

        <!-- Payment ID -->
        <div class="flex items-center gap-2 min-w-0">
          <code class="text-xs sm:text-sm font-mono font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg truncate max-w-[200px] sm:max-w-none">
            {{ inv.payment.id }}
          </code>
        </div>

        <!-- Status -->
        <span :class="['flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold flex-shrink-0',
                        statusCls(inv.payment.status)]">
          <span :class="['w-1.5 h-1.5 rounded-full', statusDot(inv.payment.status)]"/>
          {{ inv.payment.status.replace(/_/g,' ') }}
        </span>

        <!-- Amount -->
        <span class="text-xl font-black text-slate-800 flex-shrink-0">
          ${{ (inv.payment.amount/100).toLocaleString('en-US',{minimumFractionDigits:2}) }}
          <span class="text-sm text-slate-400 font-normal ml-1">{{ inv.payment.currency }}</span>
        </span>

        <!-- Merchant · Shop -->
        <div class="flex items-center gap-1.5 text-sm text-slate-500 flex-shrink-0">
          <span class="font-semibold text-slate-700">{{ inv.payment.shopName }}</span>
        </div>

        <!-- Actions right -->
        <Button label="Actions" icon="pi pi-chevron-down" icon-pos="right"
                severity="secondary" outlined size="small" class="ml-auto flex-shrink-0"
                @click="showActions = !showActions" />
      </div>
    </div>

    <!-- ── Main: 2-column grid ────────────────────────────────────────────── -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">

      <!-- Left (wider): Payment Information -->
      <div class="lg:col-span-2 bg-white rounded-2xl border border-slate-200">
        <div class="px-5 py-3.5 border-b border-slate-100">
          <h2 class="font-semibold text-slate-800 text-sm">Payment Information</h2>
        </div>
        <div class="px-5 py-4 grid grid-cols-1 sm:grid-cols-2 gap-x-8">
          <!-- Left sub-column -->
          <div class="space-y-0">
            <InfoRow label="Status">
              <span :class="['px-2 py-0.5 rounded-full text-xs font-bold', statusCls(inv.payment.status)]">
                {{ inv.payment.status.replace(/_/g,' ') }}
              </span>
            </InfoRow>
            <InfoRow label="Merchant ID" :value="inv.payment.shopId" mono copy />
            <InfoRow label="Order ID"    :value="inv.payment.merchantOrderId" mono />
            <InfoRow label="Created At"  :value="fmtFull(inv.payment.createdAt)" />
            <InfoRow label="Updated At"  :value="fmtFull(inv.payment.updatedAt)" />
            <InfoRow label="Amount"      :value="`$${(inv.payment.amount/100).toFixed(2)} ${inv.payment.currency}`" mono />
            <InfoRow label="Description" :value="'—'" />
            <InfoRow label="Type"        :value="inv.payment.type ?? '—'" />
          </div>
          <!-- Right sub-column -->
          <div class="space-y-0">
            <InfoRow v-if="inv.fees" label="Fee"
                     :value="`$${(inv.fees.feeAmount/100).toFixed(2)}`" mono />
            <InfoRow v-if="inv.fees" label="Pay (Net)"
                     :value="`$${(inv.fees.netAmount/100).toFixed(2)}`" mono />
            <InfoRow label="Customer Email" :value="'—'" />
            <InfoRow label="Customer Phone" :value="'—'" />
            <InfoRow label="Customer IP"    :value="inv.customer.customerIp ?? '—'" mono />
            <InfoRow label="Customer Country" :value="inv.customer.customerCountry ?? '—'" />
            <InfoRow label="Risk Decision">
              <span :class="['text-xs font-semibold px-2 py-0.5 rounded-full', riskCls(inv.payment.riskDecision)]">
                {{ inv.payment.riskDecision ?? 'ALLOW' }}
              </span>
            </InfoRow>
            <InfoRow label="Payment Method" :value="inv.payment.paymentMethod ?? '—'" />
          </div>
        </div>
      </div>

      <!-- Right (narrower): Financial Information -->
      <div class="flex flex-col gap-4">
        <div class="bg-white rounded-2xl border border-slate-200">
          <div class="px-5 py-3.5 border-b border-slate-100">
            <h2 class="font-semibold text-slate-800 text-sm">Financial Information</h2>
          </div>
          <div class="px-5 py-4">
            <div v-if="inv.fees" class="space-y-0">
              <FinRow label="Amount"
                      :value="`$${(inv.fees.grossAmount/100).toFixed(2)}`"
                      :currency="inv.fees.currency" />
              <FinRow label="Platform Fee"
                      :value="`-$${(inv.fees.feeAmount/100).toFixed(2)}`"
                      red />
              <FinRow v-if="inv.fees.feePercent" label="Fee Rate"
                      :value="`${inv.fees.feePercent}%`" small />
              <div class="border-t border-slate-100 my-2"/>
              <FinRow label="Net Amount"
                      :value="`$${(inv.fees.netAmount/100).toFixed(2)}`"
                      :currency="inv.fees.currency" bold />
            </div>
            <div v-else class="py-6 text-center text-slate-400 text-sm">
              <i class="pi pi-info-circle text-2xl text-slate-200 block mb-2"/>
              Available after payment succeeds
            </div>
          </div>
        </div>

        <!-- Support info -->
        <div class="bg-blue-50 border border-blue-100 rounded-2xl p-4">
          <p class="text-xs font-bold text-blue-700 mb-2.5">Support Reference</p>
          <div class="space-y-1.5">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs text-blue-600">Payment ID</span>
              <div class="flex items-center gap-1.5">
                <code class="text-[10px] font-mono text-blue-800 truncate max-w-[120px]">
                  {{ inv.support.paymentIdCopyable }}
                </code>
                <button class="text-blue-400 hover:text-blue-600 flex-shrink-0"
                        @click="copy(inv.support.paymentIdCopyable)">
                  <i class="pi pi-copy text-xs"/>
                </button>
              </div>
            </div>
            <p class="text-[10px] text-blue-500 italic">{{ inv.support.logCorrelationHint }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- ── Bottom: Timeline | Selected Connector | Provider Response ──────── -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">

      <!-- Timeline -->
      <div class="bg-white rounded-2xl border border-slate-200">
        <div class="flex items-center justify-between px-5 py-3.5 border-b border-slate-100">
          <h2 class="font-semibold text-slate-800 text-sm">Timeline</h2>
          <span class="text-xs text-slate-400">{{ inv.timeline.length }} events</span>
        </div>
        <div class="px-5 py-4">
          <div v-if="inv.timeline.length" class="relative">
            <div class="absolute left-3.5 top-3 bottom-3 w-px bg-slate-100"/>
            <div v-for="(e,i) in inv.timeline" :key="i" class="relative flex gap-3 mb-3.5 last:mb-0">
              <div :class="['flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center z-10 border-2 border-white shadow-sm', tlBg(e.type)]">
                <i :class="['text-white', tlIcon(e.type)]" style="font-size:9px"/>
              </div>
              <div class="flex-1 pt-0.5 min-w-0">
                <p class="text-xs font-medium text-slate-700 leading-snug">{{ e.description }}</p>
                <div class="flex items-center gap-1.5 mt-0.5">
                  <span class="text-[10px] text-slate-400">{{ fmtFull(e.timestamp) }}</span>
                  <span class="text-[10px] text-slate-300">·</span>
                  <span class="text-[10px] text-slate-400">{{ e.actor }}</span>
                </div>
              </div>
            </div>
          </div>
          <div v-else class="py-6 text-center text-slate-400 text-sm">No events</div>
        </div>
      </div>

      <!-- Selected Connector -->
      <div class="bg-white rounded-2xl border border-slate-200">
        <div class="px-5 py-3.5 border-b border-slate-100">
          <h2 class="font-semibold text-slate-800 text-sm">Selected Connector</h2>
        </div>
        <div class="px-5 py-4">
          <div v-if="inv.connector">
            <!-- Provider badge -->
            <div class="flex items-center gap-3 p-3 bg-slate-50 rounded-xl mb-4 border border-slate-100">
              <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-slate-700 to-slate-900 flex items-center justify-center flex-shrink-0 shadow-sm">
                <i class="pi pi-server text-white text-sm"/>
              </div>
              <div class="flex-1 min-w-0">
                <p class="font-bold text-slate-800 text-sm">{{ inv.connector.providerCode }}</p>
                <p class="text-xs text-slate-400">Payment Provider</p>
              </div>
              <span class="text-xs bg-emerald-100 text-emerald-700 font-bold px-2 py-0.5 rounded-full flex-shrink-0">
                ACTIVE
              </span>
            </div>
            <div class="space-y-0">
              <InfoRow label="Provider Code" :value="inv.connector.providerCode" mono />
              <InfoRow v-if="inv.connector.connectorId" label="Connector"
                       :value="inv.connector.connectorId.substring(0,12)+'…'" mono />
              <InfoRow v-if="inv.connector.terminalId" label="Terminal"
                       :value="inv.connector.terminalId.substring(0,12)+'…'" mono />
            </div>
            <div v-if="succeededAttempt" class="mt-3 p-3 bg-emerald-50 rounded-xl border border-emerald-100">
              <p class="text-[10px] font-bold text-emerald-700 uppercase tracking-wide mb-1">Payment Reference</p>
              <code class="text-xs text-emerald-700 break-all leading-relaxed">{{ succeededAttempt.providerPaymentRef }}</code>
            </div>
          </div>
          <div v-else class="py-8 text-center text-slate-400 text-sm">
            <i class="pi pi-sitemap text-3xl text-slate-200 block mb-2"/>
            No connector selected
          </div>
        </div>
      </div>

      <!-- Provider Response -->
      <div class="bg-white rounded-2xl border border-slate-200">
        <div class="px-5 py-3.5 border-b border-slate-100">
          <h2 class="font-semibold text-slate-800 text-sm">Provider Response</h2>
        </div>
        <div class="px-5 py-4">
          <div v-if="mainAttempt">
            <!-- Status -->
            <div class="flex items-center gap-2 mb-3">
              <span :class="['px-2.5 py-1 rounded-full text-xs font-bold', attemptCls(mainAttempt.status)]">
                {{ mainAttempt.status }}
              </span>
              <span v-if="mainAttempt.normalizedErrorCode"
                    class="text-xs text-red-500 bg-red-50 px-2 py-0.5 rounded-full font-semibold">
                {{ mainAttempt.normalizedErrorCode }}
              </span>
            </div>
            <div class="space-y-0 mb-3">
              <InfoRow v-if="mainAttempt.providerStatus"     label="Status"   :value="mainAttempt.providerStatus" mono />
              <InfoRow v-if="mainAttempt.providerPaymentRef" label="Ref ID"   :value="mainAttempt.providerPaymentRef.substring(0,18)+'…'" mono />
              <InfoRow v-if="mainAttempt.customerMessage"    label="Message"  :value="mainAttempt.customerMessage" />
            </div>
            <!-- Raw response -->
            <div v-if="mainAttempt.rawResponse">
              <details>
                <summary class="cursor-pointer text-xs text-slate-400 hover:text-slate-600 font-medium select-none">
                  Raw response ▾
                </summary>
                <pre class="mt-2 p-3 bg-slate-50 rounded-xl text-[10px] text-slate-600 overflow-x-auto max-h-36 font-mono leading-relaxed">{{ prettyJson(mainAttempt.rawResponse) }}</pre>
              </details>
            </div>
            <!-- Error details -->
            <div v-if="mainAttempt.errorCode" class="mt-3 p-3 bg-red-50 rounded-xl border border-red-100">
              <p class="text-[10px] font-bold text-red-700 uppercase tracking-wide mb-1">Error</p>
              <code class="text-xs text-red-600">{{ mainAttempt.errorCode }}</code>
              <p v-if="mainAttempt.errorMessage" class="text-xs text-red-500 mt-1">{{ mainAttempt.errorMessage }}</p>
            </div>
          </div>
          <div v-else class="py-8 text-center text-slate-400 text-sm">
            <i class="pi pi-inbox text-3xl text-slate-200 block mb-2"/>
            No provider response
          </div>
        </div>
      </div>
    </div>

    <!-- ── Attempts (if multiple) ─────────────────────────────────────────── -->
    <div v-if="inv.attempts.length > 1" class="bg-white rounded-2xl border border-slate-200">
      <div class="px-5 py-3.5 border-b border-slate-100">
        <h2 class="font-semibold text-slate-800 text-sm">
          All Attempts
          <span class="text-slate-400 font-normal ml-1">({{ inv.attempts.length }})</span>
        </h2>
      </div>
      <div class="px-5 py-3 space-y-2">
        <div v-for="a in inv.attempts" :key="a.id"
             class="flex items-center gap-3 py-2 border-b border-slate-50 last:border-0 text-sm">
          <span class="font-mono text-slate-400 text-xs w-4">#{{ a.attemptNumber }}</span>
          <span :class="['px-2 py-0.5 rounded-full text-xs font-bold', attemptCls(a.status)]">{{ a.status }}</span>
          <span class="font-medium text-slate-700">{{ a.providerCode }}</span>
          <span v-if="a.normalizedErrorCode" class="text-xs text-red-500">{{ a.normalizedErrorCode }}</span>
          <span class="ml-auto text-xs text-slate-400">{{ a.startedAt ? fmtFull(a.startedAt) : '' }}</span>
        </div>
      </div>
    </div>

  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, defineComponent, h } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast }   from 'primevue/usetoast'
import { paymentApi } from '@/api/payments'
import type { PaymentInvestigationResponse, InvestigationAttemptSummary } from '@/types'
import ProgressSpinner from 'primevue/progressspinner'
import Button          from 'primevue/button'

const route  = useRoute()
const router = useRouter()
const toast  = useToast()
const id     = route.params.id as string

const loading     = ref(true)
const inv         = ref<PaymentInvestigationResponse | null>(null)
const showActions = ref(false)

onMounted(async () => {
  try {
    const { data } = await paymentApi.investigation(id)
    inv.value = data.data
  } catch { inv.value = null }
  finally  { loading.value = false }
})

// ── Derived ───────────────────────────────────────────────────────────────────

const succeededAttempt = computed<InvestigationAttemptSummary | undefined>(() =>
  inv.value?.attempts.find(a => a.status==='SUCCEEDED'))

const lastAttempt = computed<InvestigationAttemptSummary | undefined>(() =>
  inv.value?.attempts.at(-1))

const mainAttempt = computed<InvestigationAttemptSummary | undefined>(() =>
  succeededAttempt.value ?? lastAttempt.value)

// ── Helpers ───────────────────────────────────────────────────────────────────

function fmtFull(iso: string) {
  return new Date(iso).toLocaleString('en-GB', { dateStyle:'short', timeStyle:'short' })
}

async function copy(text: string) {
  await navigator.clipboard.writeText(text)
  toast.add({ severity:'info', summary:'Copied', life:1500 })
}

function prettyJson(raw: string) {
  try { return JSON.stringify(JSON.parse(raw), null, 2) } catch { return raw }
}

// ── Status helpers ────────────────────────────────────────────────────────────

function statusCls(s: string) {
  const m: Record<string,string> = {
    SUCCEEDED:'bg-emerald-100 text-emerald-700', FAILED:'bg-red-100 text-red-600',
    DECLINED:'bg-orange-100 text-orange-600', IN_PROGRESS:'bg-blue-100 text-blue-700',
    PENDING:'bg-amber-100 text-amber-700', CREATED:'bg-slate-100 text-slate-500',
    REFUNDED:'bg-violet-100 text-violet-700', PARTIALLY_REFUNDED:'bg-violet-50 text-violet-600',
    CANCELLED:'bg-slate-100 text-slate-400', EXPIRED:'bg-slate-100 text-slate-400'
  }
  return m[s] ?? 'bg-slate-100 text-slate-500'
}
function statusDot(s: string) {
  const m: Record<string,string> = {
    SUCCEEDED:'bg-emerald-500', FAILED:'bg-red-500', DECLINED:'bg-orange-400',
    IN_PROGRESS:'bg-blue-500', PENDING:'bg-amber-500', REFUNDED:'bg-violet-500'
  }
  return m[s] ?? 'bg-slate-400'
}
function attemptCls(s: string) {
  const m: Record<string,string> = {
    SUCCEEDED:'bg-emerald-100 text-emerald-700', FAILED:'bg-red-100 text-red-600',
    DECLINED:'bg-orange-100 text-orange-600', PROCESSING:'bg-blue-100 text-blue-600',
    ERROR:'bg-orange-100 text-orange-600', TIMEOUT:'bg-amber-100 text-amber-600',
    PENDING:'bg-slate-100 text-slate-500'
  }
  return m[s] ?? 'bg-slate-100 text-slate-500'
}
function riskCls(r?: string) {
  if (!r || r==='ALLOW') return 'bg-emerald-100 text-emerald-700'
  if (r==='REVIEW')      return 'bg-amber-100 text-amber-700'
  if (r==='BLOCK')       return 'bg-red-100 text-red-600'
  return 'bg-blue-100 text-blue-700'
}

// ── Timeline helpers ──────────────────────────────────────────────────────────

function tlBg(type: string) {
  if (type.includes('SUCCEEDED'))                   return 'bg-emerald-500'
  if (type.includes('FAILED')||type.includes('DECLINED')) return 'bg-red-400'
  if (type.includes('ATTEMPT_STARTED'))             return 'bg-slate-400'
  if (type.includes('WEBHOOK_SENT'))                return 'bg-blue-400'
  if (type.includes('WEBHOOK'))                     return 'bg-amber-400'
  if (type.includes('REFUND'))                      return 'bg-violet-400'
  return 'bg-blue-500'
}
function tlIcon(type: string) {
  if (type.includes('SUCCEEDED'))                   return 'pi pi-check'
  if (type.includes('FAILED')||type.includes('DECLINED')) return 'pi pi-times'
  if (type.includes('ATTEMPT_STARTED'))             return 'pi pi-bolt'
  if (type.includes('WEBHOOK'))                     return 'pi pi-send'
  if (type.includes('REFUND'))                      return 'pi pi-replay'
  return 'pi pi-circle-fill'
}

// ── Inline components ─────────────────────────────────────────────────────────

const InfoRow = defineComponent({
  props: ['label','value','mono','copy'],
  setup(props, { slots }) {
    return () => h('div', {
      class:'flex items-center justify-between py-2 border-b border-slate-50 last:border-0 gap-3 min-h-[34px]'
    }, [
      h('span', { class:'text-xs text-slate-400 flex-shrink-0 w-28' }, props.label),
      slots.default
        ? h('div', { class:'flex items-center gap-1.5' }, slots.default())
        : h('span', { class:`text-xs font-medium text-slate-700 text-right truncate max-w-[180px] ${props.mono?'font-mono':''}` }, props.value ?? '—')
    ])
  }
})

const FinRow = defineComponent({
  props: ['label','value','currency','red','bold','small'],
  setup(props) {
    return () => h('div', { class:'flex items-center justify-between py-2 border-b border-slate-50 last:border-0' }, [
      h('span', { class:'text-sm text-slate-500' }, props.label),
      h('div', { class:'flex items-center gap-1.5' }, [
        h('span', { class:`font-mono ${props.bold?'text-base font-black text-emerald-600':props.small?'text-xs text-slate-400':'text-sm font-semibold'} ${props.red?'text-red-500':'text-slate-800'}` }, props.value),
        props.currency && h('span', { class:'text-xs text-slate-400' }, props.currency)
      ])
    ])
  }
})
</script>
