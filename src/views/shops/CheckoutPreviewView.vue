<template>
  <div class="preview-root">

    <!-- ── Back + title ──────────────────────────────────────────────────────── -->
    <div class="flex items-center gap-3 mb-6">
      <Button icon="pi pi-arrow-left" text rounded @click="router.push(`/shops/${shopId}`)" />
      <div>
        <h1 class="text-xl font-bold" style="color:#f1f5f9">Checkout Preview</h1>
        <p class="text-xs" style="color:#475569">{{ shop?.displayName || shop?.name || '…' }} · visual mockup only</p>
      </div>
      <div class="ml-auto">
        <span class="demo-badge">DEMO PREVIEW — no real payment processing</span>
      </div>
    </div>

    <!-- ── Loading ────────────────────────────────────────────────────────────── -->
    <div v-if="loading" class="flex justify-center py-20">
      <i class="pi pi-spin pi-spinner text-3xl" style="color:#475569" />
    </div>

    <div v-else class="preview-layout">

      <!-- ── Left: Config summary ───────────────────────────────────────────── -->
      <div class="config-panel">
        <div class="config-section">
          <h3 class="config-title">Checkout Settings</h3>
          <div v-if="settings" class="config-rows">
            <div v-for="(val, key) in displaySettings" :key="key" class="config-row">
              <span class="config-key">{{ key }}</span>
              <span class="config-val" :class="val === 'Yes' ? 'val-yes' : val === 'No' ? 'val-no' : ''">{{ val }}</span>
            </div>
          </div>
          <p v-else class="text-xs" style="color:#475569">No checkout settings configured</p>
        </div>

        <div class="config-section">
          <h3 class="config-title">Enabled Payment Methods ({{ enabledOptions.length }})</h3>
          <div v-if="enabledOptions.length" class="space-y-2">
            <div v-for="opt in enabledOptions" :key="opt.id" class="method-badge">
              <i :class="['pi', methodIcon(opt.paymentMethod), 'method-icon']" />
              <div>
                <p class="text-xs font-semibold" style="color:#cbd5e1">{{ opt.customName || opt.name }}</p>
                <p class="text-[10px]" style="color:#475569">
                  {{ opt.currency || 'Any currency' }}
                  <template v-if="opt.minAmount"> · min {{ opt.minAmount }}</template>
                  <template v-if="opt.maxAmount"> · max {{ opt.maxAmount }}</template>
                </p>
              </div>
            </div>
          </div>
          <p v-else class="text-xs" style="color:#475569">No enabled checkout options — nothing will appear on checkout page</p>
        </div>
      </div>

      <!-- ── Right: Visual mockup ────────────────────────────────────────────── -->
      <div class="mockup-wrapper">
        <div class="mockup-frame">

          <!-- Browser chrome -->
          <div class="browser-bar">
            <div class="browser-dots">
              <span class="dot dot-r" /><span class="dot dot-y" /><span class="dot dot-g" />
            </div>
            <div class="browser-url">
              <i class="pi pi-lock" style="font-size:9px;color:#64748b;margin-right:4px" />
              <span>checkout.payorch.com/pay/{{ mockOrderId }}</span>
            </div>
          </div>

          <!-- Checkout page content -->
          <div class="checkout-page" :style="checkoutPageStyle">

            <!-- Header -->
            <div class="checkout-header">
              <div v-if="settings?.showLogo !== false" class="checkout-logo">
                <i class="pi pi-bolt" style="font-size:18px;color:#3b82f6" />
              </div>
              <div v-if="settings?.showShopInfo !== false" class="checkout-shop-info">
                <p class="checkout-shop-name">{{ shop?.displayName || shop?.name }}</p>
              </div>
              <button v-if="settings?.cancelButton !== false" class="checkout-cancel-btn">
                <i class="pi pi-times" style="font-size:10px" />
              </button>
            </div>

            <!-- Body -->
            <div class="checkout-body">
              <p class="checkout-heading">Complete your payment</p>

              <!-- Amount section -->
              <div class="checkout-section">
                <label class="checkout-label">Amount</label>
                <div class="checkout-amount-display">
                  <span class="checkout-amount-value">{{ mockAmount }}</span>
                  <span class="checkout-amount-currency">{{ primaryCurrency }}</span>
                </div>
                <!-- Predefined amounts -->
                <div v-if="predefinedAmounts.length" class="predefined-amounts">
                  <button
                    v-for="a in predefinedAmounts" :key="a"
                    class="preset-btn"
                    :class="mockAmount === String(a) ? 'preset-btn--active' : ''"
                    @click="mockAmount = String(a)"
                  >{{ a }}</button>
                </div>
              </div>

              <!-- Payment methods -->
              <div class="checkout-section">
                <label class="checkout-label">Select payment method</label>
                <div class="payment-methods">
                  <button
                    v-for="opt in enabledOptions.slice(0, 6)"
                    :key="opt.id"
                    class="method-btn"
                    :class="selectedMethod === opt.id ? 'method-btn--active' : ''"
                    @click="selectedMethod = opt.id"
                  >
                    <i :class="['pi', methodIcon(opt.paymentMethod), 'method-btn-icon']" />
                    <span class="method-btn-label">{{ opt.customName || methodLabel(opt.paymentMethod) }}</span>
                  </button>
                  <div v-if="!enabledOptions.length" class="no-methods">
                    No payment methods configured
                  </div>
                </div>
              </div>

              <!-- Pay button -->
              <button class="pay-btn" disabled>
                <i class="pi pi-lock" style="font-size:11px;margin-right:6px" />
                Pay {{ mockAmount }} {{ primaryCurrency }}
                <span class="demo-pill">DEMO</span>
              </button>

              <!-- Back to shop -->
              <div v-if="settings?.backToShopButton !== false" class="back-link">
                <i class="pi pi-arrow-left" style="font-size:9px;margin-right:4px" />
                Back to {{ shop?.displayName || shop?.name }}
              </div>

              <!-- Footer -->
              <div v-if="primaryFooterText" class="checkout-footer-text">
                {{ primaryFooterText }}
              </div>
            </div>

            <!-- Footer info -->
            <div class="checkout-footer">
              <div v-if="settings?.showCreationDate !== false" class="checkout-meta">
                Order created {{ mockDate }}
              </div>
              <div class="checkout-timeout" v-if="settings?.checkoutTimeoutMinutes">
                Expires in {{ settings.checkoutTimeoutMinutes }}m
              </div>
            </div>

          </div>
        </div>

        <!-- Theme info -->
        <div class="theme-pill">
          Theme: <strong>{{ settings?.checkoutThemeCode || 'default' }}</strong>
        </div>
      </div>

    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { shopApi } from '@/api/shops'
import { checkoutOptionApi } from '@/api/checkoutOptions'
import type { ShopResponse, CheckoutSettingsResponse, CheckoutOptionResponse } from '@/types'
import Button from 'primevue/button'

const route  = useRoute()
const router = useRouter()
const shopId = route.params.id as string

const shop           = ref<ShopResponse | null>(null)
const settings       = ref<CheckoutSettingsResponse | null>(null)
const options        = ref<CheckoutOptionResponse[]>([])
const loading        = ref(true)
const selectedMethod = ref('')
const mockAmount     = ref('100')

const mockOrderId = 'ord_' + Math.random().toString(36).substring(2, 10).toUpperCase()
const mockDate    = new Date().toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })

const enabledOptions = computed(() => options.value.filter(o => o.status === 'ENABLED'))

const primaryCurrency = computed(() => {
  const opt = enabledOptions.value[0]
  return opt?.currency || 'USD'
})

const predefinedAmounts = computed(() => {
  const opt = enabledOptions.value[0]
  if (!opt) return []
  return [opt.predefinedAmount1, opt.predefinedAmount2, opt.predefinedAmount3].filter(Boolean) as number[]
})

const primaryFooterText = computed(() =>
  enabledOptions.value.find(o => o.footerText)?.footerText ?? null
)

const displaySettings = computed(() => {
  if (!settings.value) return {}
  const s = settings.value
  return {
    'Show Logo':           s.showLogo ? 'Yes' : 'No',
    'Show Shop Info':      s.showShopInfo ? 'Yes' : 'No',
    'Cancel Button':       s.cancelButton ? 'Yes' : 'No',
    'Back to Shop':        s.backToShopButton ? 'Yes' : 'No',
    'Show Decline Reason': s.showDeclineReason ? 'Yes' : 'No',
    'Show Creation Date':  s.showCreationDate ? 'Yes' : 'No',
    'Skip Checkout Page':  s.skipCheckoutPage ? 'Yes' : 'No',
    'Customer Cards':      s.customerCards ? 'Yes' : 'No',
    'Pre-fill Fields':     s.preFillCheckoutFields ? 'Yes' : 'No',
    'Use JWT':             s.useJwt ? 'Yes' : 'No',
    'Theme Code':          s.checkoutThemeCode || 'default',
    'Timeout':             `${s.checkoutTimeoutMinutes ?? 30} min`,
  }
})

const checkoutPageStyle = computed(() => ({
  background: '#ffffff',
  minHeight: '500px',
}))

function methodIcon(method: string) {
  const icons: Record<string, string> = {
    CARD: 'pi-credit-card',
    BANK_TRANSFER: 'pi-building-columns',
    WALLET: 'pi-wallet',
    BNPL: 'pi-calendar',
    CRYPTO: 'pi-bitcoin',
  }
  return icons[method] || 'pi-circle'
}

function methodLabel(method: string) {
  const labels: Record<string, string> = {
    CARD: 'Card',
    BANK_TRANSFER: 'Bank Transfer',
    WALLET: 'E-Wallet',
    BNPL: 'Buy Now Pay Later',
    CRYPTO: 'Crypto',
  }
  return labels[method] || method
}

onMounted(async () => {
  loading.value = true
  try {
    const [shopRes, settingsRes, optionsRes] = await Promise.all([
      shopApi.getById(shopId),
      shopApi.getCheckoutSettings(shopId),
      checkoutOptionApi.list({ shopId, size: 100 }),
    ])
    shop.value     = shopRes.data.data
    settings.value = settingsRes.data.data
    options.value  = optionsRes.data.data.content

    if (enabledOptions.value.length) {
      selectedMethod.value = enabledOptions.value[0].id
      if (enabledOptions.value[0].defaultAmount) {
        mockAmount.value = String(enabledOptions.value[0].defaultAmount)
      }
    }
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.preview-root {
  padding-bottom: 40px;
}

/* ── Demo badge ── */
.demo-badge {
  font-size:    10px;
  font-weight:  800;
  padding:      5px 14px;
  border-radius:20px;
  background:   rgba(245,158,11,0.15);
  border:       1px solid rgba(245,158,11,0.25);
  color:        #fbbf24;
  letter-spacing:0.06em;
  text-transform:uppercase;
}

/* ── Layout ── */
.preview-layout {
  display:               grid;
  grid-template-columns: 280px 1fr;
  gap:                   24px;
  align-items:           start;
}

/* ── Config panel ── */
.config-panel {
  display:        flex;
  flex-direction: column;
  gap:            16px;
}
.config-section {
  background:    rgba(255,255,255,0.04);
  border:        1px solid rgba(255,255,255,0.08);
  border-radius: 14px;
  padding:       16px;
}
.config-title {
  font-size:    11px;
  font-weight:  700;
  color:        #64748b;
  text-transform:uppercase;
  letter-spacing:0.06em;
  margin-bottom:10px;
}
.config-rows { display:flex; flex-direction:column; gap:4px; }
.config-row  { display:flex; align-items:center; justify-content:space-between; padding:4px 0; }
.config-key  { font-size:11px; color:#475569; }
.config-val  { font-size:11px; font-weight:600; color:#94a3b8; }
.val-yes     { color:#4ade80 !important; }
.val-no      { color:#64748b !important; }

.method-badge {
  display:       flex;
  align-items:   center;
  gap:           10px;
  padding:       8px 10px;
  border-radius: 10px;
  background:    rgba(255,255,255,0.03);
  border:        1px solid rgba(255,255,255,0.06);
}
.method-icon { font-size:14px; color:#60a5fa; flex-shrink:0; }

/* ── Mockup wrapper ── */
.mockup-wrapper {
  display:        flex;
  flex-direction: column;
  align-items:    center;
  gap:            12px;
}

/* ── Browser frame ── */
.mockup-frame {
  width:         100%;
  max-width:     560px;
  border-radius: 16px;
  overflow:      hidden;
  box-shadow:    0 24px 60px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.06);
}

.browser-bar {
  display:         flex;
  align-items:     center;
  gap:             10px;
  padding:         10px 14px;
  background:      #1e293b;
  border-bottom:   1px solid rgba(255,255,255,0.06);
}
.browser-dots { display:flex; gap:5px; flex-shrink:0; }
.dot          { width:10px; height:10px; border-radius:50%; }
.dot-r        { background:#ef4444; }
.dot-y        { background:#f59e0b; }
.dot-g        { background:#22c55e; }
.browser-url  {
  flex:          1;
  background:    rgba(255,255,255,0.06);
  border-radius: 6px;
  padding:       4px 10px;
  font-size:     11px;
  color:         #64748b;
  font-family:   monospace;
  display:       flex;
  align-items:   center;
}

/* ── Checkout page (light theme) ── */
.checkout-page {
  display:        flex;
  flex-direction: column;
  background:     #f8fafc;
}

.checkout-header {
  display:         flex;
  align-items:     center;
  gap:             10px;
  padding:         16px 20px;
  background:      #ffffff;
  border-bottom:   1px solid #e2e8f0;
}
.checkout-logo {
  width:  36px;
  height: 36px;
  border-radius: 8px;
  background: #eff6ff;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.checkout-shop-info { flex:1; }
.checkout-shop-name {
  font-size:   13px;
  font-weight: 700;
  color:       #0f172a;
}
.checkout-cancel-btn {
  width:         28px;
  height:        28px;
  border-radius: 50%;
  background:    #f1f5f9;
  border:        1px solid #e2e8f0;
  display:       flex;
  align-items:   center;
  justify-content:center;
  color:         #64748b;
  cursor:        default;
  flex-shrink:   0;
}

.checkout-body { padding: 20px; flex:1; }
.checkout-heading {
  font-size:    18px;
  font-weight:  700;
  color:        #0f172a;
  margin-bottom:16px;
}

.checkout-section { margin-bottom:16px; }
.checkout-label {
  display:      block;
  font-size:    11px;
  font-weight:  600;
  color:        #64748b;
  text-transform:uppercase;
  letter-spacing:0.06em;
  margin-bottom:8px;
}

.checkout-amount-display {
  display:     flex;
  align-items: baseline;
  gap:         6px;
  padding:     12px 14px;
  background:  #f1f5f9;
  border:      2px solid #e2e8f0;
  border-radius:10px;
}
.checkout-amount-value    { font-size:22px; font-weight:800; color:#0f172a; }
.checkout-amount-currency { font-size:13px; font-weight:600; color:#64748b; }

.predefined-amounts { display:flex; gap:6px; flex-wrap:wrap; margin-top:8px; }
.preset-btn {
  padding:       6px 12px;
  border-radius: 8px;
  font-size:     12px;
  font-weight:   600;
  color:         #334155;
  background:    #f1f5f9;
  border:        1px solid #e2e8f0;
  cursor:        pointer;
  transition:    all 0.15s;
}
.preset-btn--active {
  background:   #3b82f6;
  border-color: #3b82f6;
  color:        #ffffff;
}

.payment-methods { display:flex; flex-direction:column; gap:8px; }
.method-btn {
  display:       flex;
  align-items:   center;
  gap:           10px;
  padding:       12px 14px;
  border-radius: 10px;
  background:    #ffffff;
  border:        2px solid #e2e8f0;
  cursor:        pointer;
  text-align:    left;
  transition:    all 0.15s;
  width:         100%;
}
.method-btn--active {
  border-color: #3b82f6;
  background:   #eff6ff;
}
.method-btn-icon  { font-size:16px; color:#3b82f6; flex-shrink:0; }
.method-btn-label { font-size:13px; font-weight:600; color:#0f172a; }
.no-methods       { font-size:12px; color:#94a3b8; padding:12px 0; text-align:center; }

.pay-btn {
  display:         flex;
  align-items:     center;
  justify-content: center;
  gap:             2px;
  width:           100%;
  padding:         14px;
  border-radius:   12px;
  background:      #94a3b8;
  color:           #ffffff;
  font-size:       14px;
  font-weight:     700;
  border:          none;
  cursor:          not-allowed;
  margin-top:      8px;
  position:        relative;
}
.demo-pill {
  position:     absolute;
  right:        12px;
  top:          50%;
  transform:    translateY(-50%);
  font-size:    9px;
  font-weight:  800;
  padding:      2px 8px;
  border-radius:20px;
  background:   rgba(245,158,11,0.25);
  color:        #fbbf24;
  letter-spacing:0.06em;
}

.back-link {
  font-size:   12px;
  color:       #64748b;
  text-align:  center;
  margin-top:  10px;
  cursor:      default;
}

.checkout-footer-text {
  font-size:   11px;
  color:       #94a3b8;
  text-align:  center;
  margin-top:  12px;
  padding:     10px;
  background:  #f8fafc;
  border-radius:8px;
  border:      1px solid #e2e8f0;
}

.checkout-footer {
  display:         flex;
  align-items:     center;
  justify-content: space-between;
  padding:         10px 20px;
  background:      #ffffff;
  border-top:      1px solid #e2e8f0;
  font-size:       10px;
  color:           #94a3b8;
}
.checkout-meta    { }
.checkout-timeout { color:#f59e0b; font-weight:600; }

/* ── Theme pill ── */
.theme-pill {
  font-size:    11px;
  color:        #475569;
  background:   rgba(255,255,255,0.04);
  border:       1px solid rgba(255,255,255,0.07);
  border-radius:20px;
  padding:      4px 14px;
}
.theme-pill strong { color:#94a3b8; }

/* ── Responsive ── */
@media (max-width: 900px) {
  .preview-layout { grid-template-columns: 1fr; }
  .mockup-wrapper { align-items:stretch; }
  .mockup-frame   { max-width:100%; }
}
</style>
