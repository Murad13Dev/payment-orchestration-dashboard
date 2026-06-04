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

  <div v-else class="space-y-4">

    <!-- ── Breadcrumb ─────────────────────────────────────────────────────── -->
    <div class="flex items-center gap-1.5 text-xs text-slate-400">
      <button class="hover:text-slate-600 transition-colors" @click="router.push('/')">Payment Orchestration</button>
      <i class="pi pi-chevron-right text-[9px]"/>
      <button class="hover:text-slate-600 transition-colors" @click="router.push('/payments')">Payments</button>
      <i class="pi pi-chevron-right text-[9px]"/>
      <span class="text-slate-600 font-medium">Payment Detail</span>
    </div>

    <!-- ── Header card ────────────────────────────────────────────────────── -->
    <div class="bg-white rounded-2xl border border-slate-200 px-5 py-4">
      <div class="flex items-center gap-3 flex-wrap">
        <!-- Back -->
        <Button icon="pi pi-arrow-left" text rounded size="small" @click="router.push('/payments')" class="flex-shrink-0 -ml-1" />

        <!-- Transaction ID -->
        <div class="flex items-center gap-1.5 min-w-0">
          <code class="text-xs font-mono text-slate-500 bg-slate-100 px-2 py-1 rounded-lg truncate max-w-[160px] sm:max-w-xs">
            {{ inv.payment.id }}
          </code>
          <button class="text-slate-300 hover:text-slate-500 flex-shrink-0" @click="copy(inv.payment.id)">
            <i class="pi pi-copy text-xs"/>
          </button>
        </div>

        <!-- Status badge -->
        <span :class="['flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold flex-shrink-0', statusCls(inv.payment.status)]">
          <span :class="['w-1.5 h-1.5 rounded-full', statusDot(inv.payment.status)]"/>
          {{ inv.payment.status.replace(/_/g,' ') }}
        </span>

        <!-- Amount (big) -->
        <div class="flex items-baseline gap-1.5 flex-shrink-0">
          <span class="text-2xl font-black text-slate-800 font-mono tabular-nums">
            {{ fmtMoney(inv.payment.amount, inv.payment.currency) }}
          </span>
          <span class="flex items-center gap-1">
            <FlagImg :code="CURRENCY_FLAGS[inv.payment.currency]" size="sm" />
            <span class="text-sm text-slate-400 font-medium">{{ inv.payment.currency }}</span>
          </span>
        </div>

        <!-- Merchant · Shop -->
        <div class="flex items-center gap-2 text-sm flex-shrink-0">
          <span class="font-semibold text-slate-700">{{ merchantName }}</span>
          <span class="text-slate-300">·</span>
          <span class="text-slate-500">{{ inv.payment.shopName }}</span>
        </div>

        <!-- Actions -->
        <div class="ml-auto flex-shrink-0 relative">
          <Button label="Actions" icon="pi pi-chevron-down" icon-pos="right"
                  severity="secondary" outlined size="small"
                  @click="showActions = !showActions" />
          <div v-if="showActions"
               class="absolute right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg z-20 py-1 min-w-[160px]"
               @mouseleave="showActions = false">
            <button v-if="canRefund"
                    class="w-full flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    @click="showActions=false">
              <i class="pi pi-replay text-violet-500 text-xs"/>Refund
            </button>
            <button class="w-full flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    @click="copy(inv.payment.id); showActions=false">
              <i class="pi pi-copy text-slate-400 text-xs"/>Copy ID
            </button>
          </div>
        </div>
      </div>

      <!-- Tabs -->
      <div class="flex gap-0 mt-4 border-b border-slate-100 -mx-5 px-5 overflow-x-auto">
        <button v-for="t in tabs" :key="t.key"
                :class="['flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors flex-shrink-0',
                  activeTab === t.key
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-slate-500 hover:text-slate-700']"
                @click="activeTab = t.key">
          {{ t.label }}
          <span v-if="t.count" class="bg-slate-100 text-slate-500 text-[10px] font-bold px-1.5 py-0.5 rounded-full">
            {{ t.count }}
          </span>
        </button>
      </div>
    </div>

    <!-- ══════════════ TAB: Payment Information ══════════════ -->
    <template v-if="activeTab === 'info'">
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">

        <!-- Left (wider): Payment Information -->
        <div class="lg:col-span-2 bg-white rounded-2xl border border-slate-200">
          <div class="px-5 py-3.5 border-b border-slate-100">
            <h2 class="font-semibold text-slate-800 text-sm">Payment Information</h2>
          </div>
          <div class="px-5 py-3 grid grid-cols-1 sm:grid-cols-2 gap-x-8">
            <!-- Left sub-column -->
            <div>
              <InfoRow label="Payment ID">
                <div class="flex items-center gap-1">
                  <code class="text-[11px] font-mono text-slate-600 truncate max-w-[140px]">{{ inv.payment.id }}</code>
                  <button class="text-slate-300 hover:text-slate-500" @click="copy(inv.payment.id)"><i class="pi pi-copy text-[10px]"/></button>
                </div>
              </InfoRow>
              <InfoRow label="Transaction ID">
                <code class="text-[11px] font-mono text-slate-600 truncate max-w-[150px]">{{ inv.payment.merchantOrderId || '—' }}</code>
              </InfoRow>
              <InfoRow label="Order ID"     :value="inv.payment.merchantOrderId || '—'" mono />
              <InfoRow label="Customer ID"  :value="inv.customer.customerCountry ? 'cust_'+inv.payment.id.slice(-8) : '—'" mono />
              <InfoRow label="Created At"   :value="fmtFull(inv.payment.createdAt)" />
              <InfoRow label="Updated At"   :value="fmtFull(inv.payment.updatedAt)" />
              <InfoRow label="IP Address"   :value="inv.customer.customerIp ?? '—'" mono />
              <InfoRow label="User Agent"   :value="'—'" />
            </div>
            <!-- Right sub-column -->
            <div>
              <InfoRow label="Currency">
                <div class="flex items-center gap-1.5">
                  <FlagImg :code="CURRENCY_FLAGS[inv.payment.currency]" size="sm" />
                  <span class="text-xs font-bold font-mono text-slate-700">{{ inv.payment.currency }}</span>
                </div>
              </InfoRow>
              <InfoRow label="Method"       :value="inv.payment.paymentMethod ?? '—'" />
              <InfoRow label="Card Details">
                <div class="flex items-center gap-1.5">
                  <span class="text-[10px] font-black px-1.5 py-0.5 rounded bg-slate-800 text-white tracking-wide">
                    {{ cardBrand(inv.payment.paymentMethod) }}
                  </span>
                  <span class="text-xs text-slate-500 font-mono">•••• ••••</span>
                </div>
              </InfoRow>
              <InfoRow label="Country">
                <div v-if="inv.customer.customerCountry" class="flex items-center gap-1.5">
                  <FlagImg :code="inv.customer.customerCountry" size="sm" />
                  <span class="text-xs font-medium text-slate-600">{{ countryName(inv.customer.customerCountry) }}</span>
                </div>
                <span v-else class="text-xs text-slate-400">—</span>
              </InfoRow>
              <InfoRow label="Risk Score"   :value="'—'" />
              <InfoRow label="Risk Decision">
                <span :class="['text-xs font-bold px-2 py-0.5 rounded-full', riskCls(inv.payment.riskDecision)]">
                  {{ inv.payment.riskDecision ?? 'ALLOW' }}
                </span>
              </InfoRow>
              <InfoRow label="Gateway"      :value="inv.connector?.providerCode ?? '—'" />
              <InfoRow label="Processor ID">
                <code v-if="succeededAttempt?.providerPaymentRef"
                      class="text-[11px] font-mono text-slate-600 truncate max-w-[140px]">
                  {{ succeededAttempt.providerPaymentRef.substring(0,18) }}…
                </code>
                <span v-else class="text-xs text-slate-400">—</span>
              </InfoRow>
            </div>
          </div>
        </div>

        <!-- Right: Financial Information -->
        <div class="bg-white rounded-2xl border border-slate-200">
          <div class="px-5 py-3.5 border-b border-slate-100">
            <h2 class="font-semibold text-slate-800 text-sm">Financial Information</h2>
          </div>
          <div class="px-5 py-4">
            <div v-if="inv.fees" class="space-y-0">
              <FinRow label="Gross Amount"
                      :value="fmtMoney(inv.fees.grossAmount, inv.fees.currency)"
                      :currency="inv.fees.currency" />
              <FinRow label="Fee"
                      :value="`-${fmtMoney(inv.fees.feeAmount, inv.fees.currency)}`"
                      :sub="inv.fees.feePercent ? inv.fees.feePercent+'%' : undefined"
                      red />
              <FinRow label="Tax"         value="—" />
              <FinRow label="Refunded"    :value="refundedTotal > 0 ? fmtMoney(refundedTotal, inv.fees.currency) : fmtMoney(0, inv.fees.currency)" />
              <div class="my-3 border-t border-slate-100"/>
              <FinRow label="Net Amount"
                      :value="fmtMoney(inv.fees.netAmount, inv.fees.currency)"
                      :currency="inv.fees.currency"
                      bold />
            </div>
            <div v-else class="py-8 text-center">
              <i class="pi pi-chart-bar text-3xl text-slate-200 block mb-2"/>
              <p class="text-sm text-slate-400">Available after payment succeeds</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Bottom 3-col: Timeline | Selected Connector | Provider Response -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">

        <!-- Timeline -->
        <div class="bg-white rounded-2xl border border-slate-200">
          <div class="flex items-center justify-between px-5 py-3.5 border-b border-slate-100">
            <h2 class="font-semibold text-slate-800 text-sm">Timeline</h2>
            <button class="text-xs text-blue-500 hover:text-blue-700 font-medium" @click="activeTab='audit'">
              View All Events
            </button>
          </div>
          <div class="px-5 py-4 max-h-80 overflow-y-auto">
            <div v-if="inv.timeline.length" class="relative">
              <div class="absolute left-3 top-3 bottom-3 w-px bg-slate-100"/>
              <div v-for="(e,i) in inv.timeline.slice(0,8)" :key="i" class="relative flex gap-3 mb-3.5 last:mb-0">
                <div :class="['flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center z-10 border-2 border-white shadow-sm', tlBg(e.type)]">
                  <i :class="['text-white', tlIcon(e.type)]" style="font-size:8px"/>
                </div>
                <div class="flex-1 pt-0.5 min-w-0">
                  <p class="text-xs font-medium text-slate-700 leading-snug">{{ e.description }}</p>
                  <div class="flex items-center gap-1.5 mt-0.5">
                    <span class="text-[10px] text-slate-400">{{ fmtFull(e.timestamp) }}</span>
                    <span class="text-[10px] text-slate-300">·</span>
                    <span class="text-[10px] text-slate-400 capitalize">{{ e.actor }}</span>
                  </div>
                </div>
              </div>
              <button v-if="inv.timeline.length > 8"
                      class="mt-2 text-xs text-blue-500 hover:text-blue-700 font-medium w-full text-center py-1"
                      @click="activeTab='audit'">
                +{{ inv.timeline.length - 8 }} more events
              </button>
            </div>
            <div v-else class="py-8 text-center text-slate-400 text-sm">No events</div>
          </div>
        </div>

        <!-- Selected Connector -->
        <div class="bg-white rounded-2xl border border-slate-200">
          <div class="px-5 py-3.5 border-b border-slate-100">
            <h2 class="font-semibold text-slate-800 text-sm">Selected Connector</h2>
          </div>
          <div class="px-5 py-4">
            <div v-if="inv.connector">
              <!-- Provider badge with logo -->
              <div class="flex items-center gap-3 p-3 bg-slate-50 rounded-xl mb-4 border border-slate-100">
                <ProviderLogo :name="inv.connector.providerCode" size="md" />
                <div class="flex-1 min-w-0">
                  <p class="font-bold text-slate-800 text-sm">{{ inv.connector.providerCode }}</p>
                  <p class="text-xs text-slate-400">Payment Provider</p>
                </div>
                <span class="text-xs bg-emerald-100 text-emerald-700 font-bold px-2 py-0.5 rounded-full flex-shrink-0">ACTIVE</span>
              </div>
              <div class="space-y-0">
                <InfoRow label="Provider">
                  <span class="text-xs font-semibold text-slate-700">{{ inv.connector.providerCode ?? '—' }}</span>
                </InfoRow>
                <InfoRow label="Amount" :value="fmtMoney(inv.payment.amount, inv.payment.currency)" mono />
                <InfoRow v-if="inv.fees" label="Fee"
                         :value="`-${fmtMoney(inv.fees.feeAmount, inv.fees.currency)}`" mono />
                <InfoRow v-if="succeededAttempt?.providerPaymentRef" label="Transaction ID">
                  <code class="text-[10px] font-mono text-slate-600 truncate max-w-[130px]">
                    {{ succeededAttempt.providerPaymentRef }}
                  </code>
                </InfoRow>
                <InfoRow v-if="succeededAttempt?.providerStatus" label="PSP Status"
                         :value="succeededAttempt.providerStatus" mono />
                <InfoRow v-if="inv.connector.terminalId" label="Terminal">
                  <code class="text-[10px] font-mono text-slate-500">{{ inv.connector.terminalId.substring(0,16) }}…</code>
                </InfoRow>
              </div>
            </div>
            <div v-else class="py-10 text-center text-slate-400 text-sm">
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
              <div class="flex items-center gap-2 mb-3">
                <span :class="['px-2.5 py-0.5 rounded-full text-xs font-bold', attemptCls(mainAttempt.status)]">
                  {{ mainAttempt.status }}
                </span>
                <span v-if="mainAttempt.normalizedErrorCode"
                      class="text-xs font-semibold text-red-500 bg-red-50 px-2 py-0.5 rounded-full">
                  {{ mainAttempt.normalizedErrorCode }}
                </span>
              </div>
              <!-- Key fields -->
              <div class="space-y-0 mb-3">
                <InfoRow v-if="mainAttempt.providerStatus"     label="Status"  :value="mainAttempt.providerStatus" mono />
                <InfoRow v-if="mainAttempt.providerPaymentRef" label="Ref ID"  :value="mainAttempt.providerPaymentRef.substring(0,18)+'…'" mono />
                <InfoRow v-if="mainAttempt.customerMessage"    label="Message" :value="mainAttempt.customerMessage" />
              </div>
              <!-- Raw response -->
              <div v-if="mainAttempt.rawResponse">
                <p class="text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-1.5">Raw Response</p>
                <pre class="p-3 bg-slate-900 rounded-xl text-[10px] text-emerald-300 overflow-x-auto max-h-48 font-mono leading-relaxed whitespace-pre-wrap">{{ prettyJson(mainAttempt.rawResponse) }}</pre>
              </div>
              <!-- Error -->
              <div v-if="mainAttempt.errorCode" class="mt-3 p-3 bg-red-50 rounded-xl border border-red-100">
                <p class="text-[10px] font-bold text-red-600 uppercase tracking-wide mb-1">Error</p>
                <code class="text-xs text-red-500">{{ mainAttempt.errorCode }}</code>
                <p v-if="mainAttempt.errorMessage" class="text-xs text-red-400 mt-1">{{ mainAttempt.errorMessage }}</p>
              </div>
            </div>
            <div v-else class="py-10 text-center text-slate-400 text-sm">
              <i class="pi pi-inbox text-3xl text-slate-200 block mb-2"/>
              No provider response
            </div>
          </div>
        </div>
      </div>
    </template>

    <!-- ══════════════ TAB: Refunds ══════════════ -->
    <template v-if="activeTab === 'refunds'">
      <div class="bg-white rounded-2xl border border-slate-200">
        <div class="flex items-center justify-between px-5 py-3.5 border-b border-slate-100">
          <h2 class="font-semibold text-slate-800 text-sm">Refunds</h2>
          <Button v-if="canRefund" label="Issue Refund" icon="pi pi-replay" size="small"
                  severity="secondary" outlined />
        </div>
        <div v-if="inv.refunds.length" class="divide-y divide-slate-50">
          <div v-for="r in inv.refunds" :key="r.id"
               class="flex items-center gap-4 px-5 py-3">
            <div class="flex-1 min-w-0">
              <code class="text-xs font-mono text-slate-500">{{ r.id.substring(0,18) }}…</code>
              <p v-if="r.reason" class="text-xs text-slate-400 mt-0.5">{{ r.reason }}</p>
            </div>
            <span class="text-sm font-semibold font-mono text-slate-700">{{ fmtMoney(r.amount, r.currency) }}</span>
            <span :class="['text-xs font-bold px-2 py-0.5 rounded-full', refundStatusCls(r.status)]">{{ r.status }}</span>
            <span class="text-xs text-slate-400 flex-shrink-0">{{ fmtFull(r.createdAt) }}</span>
          </div>
        </div>
        <div v-else class="py-14 text-center">
          <i class="pi pi-replay text-4xl text-slate-200 block mb-3"/>
          <p class="text-slate-400 text-sm">No refunds issued</p>
          <Button v-if="canRefund" label="Issue Refund" icon="pi pi-replay" class="mt-4"
                  severity="secondary" outlined size="small" />
        </div>
      </div>
    </template>

    <!-- ══════════════ TAB: Provider ══════════════ -->
    <template v-if="activeTab === 'provider'">
      <div class="bg-white rounded-2xl border border-slate-200">
        <div class="px-5 py-3.5 border-b border-slate-100">
          <h2 class="font-semibold text-slate-800 text-sm">Payment Attempts</h2>
        </div>
        <div v-if="inv.attempts.length" class="divide-y divide-slate-50">
          <div v-for="a in inv.attempts" :key="a.id"
               class="flex items-center gap-4 px-5 py-3.5">
            <div class="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center flex-shrink-0">
              <span class="text-xs font-bold text-slate-500">#{{ a.attemptNumber }}</span>
            </div>
            <div class="flex-1 min-w-0">
              <div class="flex items-center gap-2 flex-wrap">
                <span :class="['text-xs font-bold px-2 py-0.5 rounded-full', attemptCls(a.status)]">{{ a.status }}</span>
                <span class="text-sm font-semibold text-slate-700">{{ a.providerCode ?? '—' }}</span>
                <span v-if="a.normalizedErrorCode" class="text-xs text-red-500 bg-red-50 px-2 py-0.5 rounded-full">{{ a.normalizedErrorCode }}</span>
              </div>
              <div v-if="a.providerPaymentRef" class="mt-1">
                <code class="text-[10px] text-slate-400 font-mono">{{ a.providerPaymentRef }}</code>
              </div>
            </div>
            <span class="text-xs text-slate-400 flex-shrink-0">{{ a.startedAt ? fmtFull(a.startedAt) : '' }}</span>
          </div>
        </div>
        <div v-else class="py-12 text-center text-slate-400 text-sm">No attempts</div>
      </div>
    </template>

    <!-- ══════════════ TAB: Audit Logs ══════════════ -->
    <template v-if="activeTab === 'audit'">
      <div class="bg-white rounded-2xl border border-slate-200">
        <div class="flex items-center justify-between px-5 py-3.5 border-b border-slate-100">
          <h2 class="font-semibold text-slate-800 text-sm">Audit Logs</h2>
          <span class="text-xs text-slate-400">{{ inv.timeline.length }} events</span>
        </div>
        <div v-if="inv.timeline.length" class="divide-y divide-slate-50">
          <div v-for="(e,i) in inv.timeline" :key="i"
               class="flex items-start gap-3 px-5 py-3">
            <div :class="['flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center mt-0.5', tlBg(e.type)]">
              <i :class="['text-white', tlIcon(e.type)]" style="font-size:9px"/>
            </div>
            <div class="flex-1 min-w-0">
              <p class="text-sm font-medium text-slate-700">{{ e.description }}</p>
              <div class="flex items-center gap-2 mt-0.5">
                <code class="text-[10px] text-slate-400 font-mono">{{ e.type }}</code>
                <span class="text-slate-200">·</span>
                <span class="text-[10px] text-slate-400 capitalize">{{ e.actor }}</span>
              </div>
            </div>
            <span class="text-xs text-slate-400 flex-shrink-0">{{ fmtFull(e.timestamp) }}</span>
          </div>
        </div>
        <div v-else class="py-12 text-center text-slate-400 text-sm">No events</div>
      </div>
    </template>

    <!-- ══════════════ TAB: Session ══════════════ -->
    <template v-if="activeTab === 'session'">
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div class="bg-white rounded-2xl border border-slate-200">
          <div class="px-5 py-3.5 border-b border-slate-100">
            <h2 class="font-semibold text-slate-800 text-sm">Customer Session</h2>
          </div>
          <div class="px-5 py-3">
            <InfoRow label="IP Address"   :value="inv.customer.customerIp ?? '—'" mono />
            <InfoRow label="Country">
              <div v-if="inv.customer.customerCountry" class="flex items-center gap-1.5">
                <FlagImg :code="inv.customer.customerCountry" size="sm" />
                <span class="text-xs font-medium text-slate-700">{{ countryName(inv.customer.customerCountry) }}</span>
              </div>
              <span v-else class="text-xs text-slate-400">—</span>
            </InfoRow>
            <InfoRow label="User Agent"   :value="'—'" />
            <InfoRow label="Device"       :value="'—'" />
            <InfoRow label="Browser"      :value="'—'" />
          </div>
        </div>
        <div class="bg-blue-50 border border-blue-100 rounded-2xl p-5">
          <p class="text-xs font-bold text-blue-700 mb-3 uppercase tracking-wide">Support Reference</p>
          <div class="space-y-2">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs text-blue-600">Payment ID</span>
              <div class="flex items-center gap-1.5">
                <code class="text-[11px] font-mono text-blue-800 truncate max-w-[140px]">{{ inv.support.paymentIdCopyable }}</code>
                <button class="text-blue-400 hover:text-blue-600" @click="copy(inv.support.paymentIdCopyable)">
                  <i class="pi pi-copy text-xs"/>
                </button>
              </div>
            </div>
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs text-blue-600">Shop ID</span>
              <code class="text-[11px] font-mono text-blue-800 truncate max-w-[140px]">{{ inv.support.shopIdCopyable }}</code>
            </div>
            <p class="text-[10px] text-blue-500 italic mt-2">{{ inv.support.logCorrelationHint }}</p>
          </div>
        </div>
      </div>
    </template>

    <!-- ══════════════ TAB: Merchant ══════════════ -->
    <template v-if="activeTab === 'merchant'">
      <div class="bg-white rounded-2xl border border-slate-200">
        <div class="px-5 py-3.5 border-b border-slate-100">
          <h2 class="font-semibold text-slate-800 text-sm">Merchant & Shop</h2>
        </div>
        <div class="px-5 py-3 grid grid-cols-1 sm:grid-cols-2 gap-x-8">
          <div>
            <InfoRow label="Shop Name"  :value="inv.payment.shopName" />
            <InfoRow label="Shop ID"    :value="inv.payment.shopId" mono />
          </div>
        </div>
      </div>
    </template>

  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, defineComponent, h } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast }   from 'primevue/usetoast'
import { paymentApi } from '@/api/payments'
import type { PaymentInvestigationResponse, InvestigationAttemptSummary } from '@/types'
import { countryName } from '@/composables/useBrand'
import FlagImg        from '@/components/FlagImg.vue'
import ProviderLogo   from '@/components/ProviderLogo.vue'
import ProgressSpinner from 'primevue/progressspinner'
import Button          from 'primevue/button'

const route  = useRoute()
const router = useRouter()
const toast  = useToast()
const id     = route.params.id as string

const loading     = ref(true)
const inv         = ref<PaymentInvestigationResponse | null>(null)
const showActions = ref(false)
const activeTab   = ref('info')

const CURRENCY_FLAGS: Record<string,string> = {
  USD:'us', EUR:'eu', GBP:'gb', AZN:'az', TRY:'tr',
  RUB:'ru', UAH:'ua', JPY:'jp', CNY:'cn', CAD:'ca',
  AUD:'au', CHF:'ch', SGD:'sg', AED:'ae', BRL:'br', INR:'in'
}

onMounted(async () => {
  try {
    const { data } = await paymentApi.investigation(id)
    inv.value = data.data
  } catch { inv.value = null }
  finally  { loading.value = false }
})

// ── Tabs ──────────────────────────────────────────────────────────────────────

const tabs = computed(() => [
  { key:'info',     label:'Payment Information' },
  { key:'merchant', label:'Merchant' },
  { key:'provider', label:'Provider', count: inv.value?.attempts.length || undefined },
  { key:'session',  label:'Session' },
  { key:'refunds',  label:'Refunds',  count: inv.value?.refunds.length || undefined },
  { key:'audit',    label:'Audit Logs', count: inv.value?.timeline.length || undefined },
])

// ── Derived ───────────────────────────────────────────────────────────────────

const succeededAttempt = computed<InvestigationAttemptSummary | undefined>(() =>
  inv.value?.attempts.find(a => a.status==='SUCCEEDED'))

const lastAttempt = computed<InvestigationAttemptSummary | undefined>(() =>
  inv.value?.attempts.at(-1))

const mainAttempt = computed<InvestigationAttemptSummary | undefined>(() =>
  succeededAttempt.value ?? lastAttempt.value)

const merchantName = computed(() => inv.value?.payment.shopName ?? '—')

const canRefund = computed(() =>
  inv.value?.payment.status === 'SUCCEEDED' || inv.value?.payment.status === 'PARTIALLY_REFUNDED')

const refundedTotal = computed(() =>
  (inv.value?.refunds ?? []).reduce((s,r) => s + r.amount, 0))

// ── Helpers ───────────────────────────────────────────────────────────────────

function fmtFull(iso: string) {
  return new Date(iso).toLocaleString('en-GB', { dateStyle:'short', timeStyle:'short' })
}

function fmtMoney(cents: number, _currency?: string) {
  return '$' + (cents / 100).toLocaleString('en-US', { minimumFractionDigits:2, maximumFractionDigits:2 })
}

async function copy(text: string) {
  await navigator.clipboard.writeText(text)
  toast.add({ severity:'info', summary:'Copied', life:1500 })
}

function prettyJson(raw: string) {
  try { return JSON.stringify(JSON.parse(raw), null, 2) } catch { return raw }
}

function cardBrand(method?: string): string {
  if (!method) return 'CARD'
  const m = method.toUpperCase()
  if (m.includes('VISA'))       return 'VISA'
  if (m.includes('MASTER'))     return 'MC'
  if (m.includes('AMEX'))       return 'AMEX'
  if (m.includes('MAESTRO'))    return 'MAESTRO'
  return m.substring(0,4)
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
function refundStatusCls(s: string) {
  const m: Record<string,string> = {
    SUCCEEDED:'bg-emerald-100 text-emerald-700', FAILED:'bg-red-100 text-red-600',
    PENDING:'bg-amber-100 text-amber-700', PROCESSING:'bg-blue-100 text-blue-600'
  }
  return m[s] ?? 'bg-slate-100 text-slate-500'
}

// ── Timeline helpers ──────────────────────────────────────────────────────────

function tlBg(type: string) {
  if (type.includes('SUCCEEDED'))                        return 'bg-emerald-500'
  if (type.includes('FAILED')||type.includes('DECLINED')) return 'bg-red-400'
  if (type.includes('ATTEMPT_STARTED'))                  return 'bg-slate-400'
  if (type.includes('WEBHOOK'))                          return 'bg-blue-400'
  if (type.includes('REFUND'))                           return 'bg-violet-400'
  return 'bg-blue-500'
}
function tlIcon(type: string) {
  if (type.includes('SUCCEEDED'))                        return 'pi pi-check'
  if (type.includes('FAILED')||type.includes('DECLINED')) return 'pi pi-times'
  if (type.includes('ATTEMPT_STARTED'))                  return 'pi pi-bolt'
  if (type.includes('WEBHOOK'))                          return 'pi pi-send'
  if (type.includes('REFUND'))                           return 'pi pi-replay'
  return 'pi pi-circle-fill'
}

// ── Inline components ─────────────────────────────────────────────────────────

const InfoRow = defineComponent({
  props: ['label','value','mono'],
  setup(props, { slots }) {
    return () => h('div', {
      class:'flex items-center justify-between py-2 border-b border-slate-50 last:border-0 gap-3 min-h-[34px]'
    }, [
      h('span', { class:'text-xs text-slate-400 flex-shrink-0 w-32' }, props.label),
      slots.default
        ? h('div', { class:'flex items-center gap-1.5' }, slots.default())
        : h('span', { class:`text-xs font-medium text-slate-700 text-right truncate max-w-[180px] ${props.mono ? 'font-mono' : ''}` }, props.value ?? '—')
    ])
  }
})

const FinRow = defineComponent({
  props: ['label','value','currency','sub','red','bold'],
  setup(props) {
    return () => h('div', { class:'flex items-center justify-between py-2.5 border-b border-slate-50 last:border-0' }, [
      h('span', { class:'text-sm text-slate-500' }, props.label),
      h('div', { class:'flex items-center gap-1.5 text-right' }, [
        props.sub && h('span', { class:'text-xs text-slate-400' }, props.sub),
        h('span', {
          class: `font-mono ${props.bold ? 'text-base font-black text-emerald-600' : 'text-sm font-semibold'} ${props.red ? 'text-red-500' : props.bold ? '' : 'text-slate-800'}`
        }, props.value),
        props.currency && h('span', { class:'text-xs text-slate-400' }, props.currency)
      ])
    ])
  }
})
</script>
