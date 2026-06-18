<template>
  <div class="settings-root">

    <!-- ── Header ──────────────────────────────────────────────────────────── -->
    <PageHeader icon="pi-cog" title="Account Settings" subtitle="Manage your profile, security and preferences" />

    <div class="settings-grid">

      <!-- ═══════════════════════════════════════════════════════════
           LEFT COLUMN: Profile + Permissions
           ═══════════════════════════════════════════════════════ -->
      <div class="flex flex-col gap-4">

        <!-- Profile card -->
        <div class="settings-card">
          <div class="card-header">
            <div class="card-header-icon" style="background: linear-gradient(135deg,#3b82f6,#6366f1)">
              <i class="pi pi-user" style="font-size:13px;color:white" />
            </div>
            <span class="card-header-title">My Profile</span>
          </div>

          <div v-if="loading" class="py-6 flex justify-center">
            <i class="pi pi-spinner pi-spin" style="font-size:20px;color:#475569" />
          </div>

          <template v-else-if="profile">
            <!-- Avatar row -->
            <div class="flex items-center gap-4 mb-5">
              <svg width="56" height="56" viewBox="0 0 56 56">
                <defs>
                  <linearGradient id="avatarGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" style="stop-color:#3b82f6" />
                    <stop offset="100%" style="stop-color:#6366f1" />
                  </linearGradient>
                </defs>
                <circle cx="28" cy="28" r="28" fill="url(#avatarGrad)" />
                <text x="28" y="28" text-anchor="middle" dominant-baseline="central"
                      fill="white" font-size="22" font-weight="700"
                      font-family="system-ui,-apple-system,sans-serif">
                  {{ profile.email.charAt(0).toUpperCase() }}
                </text>
              </svg>
              <div>
                <p class="font-semibold text-base" style="color:#f1f5f9">{{ profile.email }}</p>
                <span :class="['role-badge', roleBadgeCls]">{{ roleLabel }}</span>
              </div>
            </div>

            <!-- Info rows -->
            <div class="info-rows">
              <div class="info-row">
                <span class="info-label">Admin ID</span>
                <code class="info-value mono">{{ profile.id.slice(0, 8) }}…</code>
              </div>
              <div class="info-row">
                <span class="info-label">Email</span>
                <span class="info-value">{{ profile.email }}</span>
              </div>
              <div class="info-row">
                <span class="info-label">Role</span>
                <span class="info-value">{{ roleLabel }}</span>
              </div>
              <div class="info-row">
                <span class="info-label">Two-Factor Auth</span>
                <span :class="['status-pill', profile.totpEnabled ? 'pill-green' : 'pill-slate']">
                  <span class="pill-dot" />
                  {{ profile.totpEnabled ? 'Enabled' : 'Disabled' }}
                </span>
              </div>
            </div>
          </template>
        </div>

        <!-- Permissions card -->
        <div class="settings-card">
          <div class="card-header">
            <div class="card-header-icon" style="background: linear-gradient(135deg,#7c3aed,#a855f7)">
              <i class="pi pi-lock" style="font-size:13px;color:white" />
            </div>
            <span class="card-header-title">Granted Permissions</span>
          </div>

          <div v-if="loading" class="py-4 flex justify-center">
            <i class="pi pi-spinner pi-spin" style="font-size:18px;color:#475569" />
          </div>

          <template v-else-if="profile">
            <p class="text-xs mb-3" style="color:#475569">
              Permissions granted by your role{{ profile.role === 'SUPER_ADMIN' ? ' (all access)' : '' }}.
            </p>
            <div class="perm-grid">
              <span v-for="perm in profile.permissions" :key="perm" class="perm-badge">
                {{ permLabel(perm) }}
              </span>
              <span v-if="profile.permissions.length === 0" class="text-xs" style="color:#475569">
                No permissions granted
              </span>
            </div>
          </template>
        </div>
      </div>

      <!-- ═══════════════════════════════════════════════════════════
           RIGHT COLUMN: Security (2FA)
           ═══════════════════════════════════════════════════════ -->
      <div class="flex flex-col gap-4">

        <!-- 2FA card -->
        <div class="settings-card">
          <div class="card-header">
            <div class="card-header-icon" style="background: linear-gradient(135deg,#059669,#10b981)">
              <i class="pi pi-shield" style="font-size:13px;color:white" />
            </div>
            <span class="card-header-title">Two-Factor Authentication</span>
            <span v-if="profile" :class="['ml-auto status-pill', profile.totpEnabled ? 'pill-green' : 'pill-red']">
              <span class="pill-dot" />
              {{ profile.totpEnabled ? 'Active' : 'Off' }}
            </span>
          </div>

          <div v-if="loading" class="py-6 flex justify-center">
            <i class="pi pi-spinner pi-spin" style="font-size:20px;color:#475569" />
          </div>

          <template v-else-if="profile">

            <!-- ── 2FA not enabled: setup flow ── -->
            <div v-if="!profile.totpEnabled">
              <div class="info-box info-box--blue mb-4">
                <i class="pi pi-info-circle text-blue-400 mt-0.5 flex-shrink-0" style="font-size:14px" />
                <p class="text-xs leading-relaxed" style="color:#93c5fd">
                  Two-factor authentication adds an extra layer of security. After enabling it,
                  you will need your authenticator app each time you log in.
                </p>
              </div>

              <!-- Step 0: initial CTA -->
              <div v-if="setupStep === 0">
                <Button label="Enable Two-Factor Authentication" icon="pi pi-shield"
                        class="w-full" :loading="tfaLoading" @click="startSetup" />
              </div>

              <!-- Step 1: QR + code -->
              <div v-else class="space-y-5">

                <!-- Step 1: Scan QR -->
                <div class="setup-step">
                  <div class="step-num">1</div>
                  <div class="flex-1">
                    <p class="text-xs font-semibold mb-2" style="color:#f1f5f9">
                      Scan the QR code with your authenticator app
                    </p>
                    <p class="text-xs mb-3" style="color:#64748b">
                      Use Google Authenticator, Authy, or any TOTP app.
                    </p>
                    <div class="qr-frame">
                      <img :src="qrCode" alt="QR Code" class="w-40 h-40 rounded-lg" />
                    </div>
                    <!-- Manual secret -->
                    <div class="secret-row mt-3">
                      <span class="text-[10px] font-medium uppercase tracking-widest" style="color:#475569">
                        Manual entry key
                      </span>
                      <div class="secret-copy">
                        <code class="select-all text-xs truncate" style="color:#a5b4fc">{{ tfaSecret }}</code>
                        <button class="copy-btn" @click="copySecret">
                          <i class="pi pi-copy" style="font-size:11px" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <!-- Step 2: verify -->
                <div class="setup-step">
                  <div class="step-num">2</div>
                  <div class="flex-1">
                    <p class="text-xs font-semibold mb-2" style="color:#f1f5f9">
                      Enter the 6-digit code from your app
                    </p>
                    <InputText v-model="tfaCode" placeholder="000 000" maxlength="6"
                               class="w-full text-center font-mono text-xl tracking-[0.5em]"
                               @keyup.enter="enableTwoFa" />
                    <small v-if="tfaError" class="text-red-400 text-xs mt-1 block">{{ tfaError }}</small>
                  </div>
                </div>

                <div class="flex gap-2 pt-1">
                  <Button label="Cancel" severity="secondary" text size="small"
                          class="flex-1" @click="cancelSetup" />
                  <Button label="Verify & Activate" class="flex-1"
                          :loading="tfaLoading" :disabled="tfaCode.length !== 6"
                          @click="enableTwoFa" />
                </div>
              </div>
            </div>

            <!-- ── 2FA enabled: disable flow ── -->
            <div v-else>
              <div class="info-box info-box--green mb-4">
                <i class="pi pi-check-circle text-emerald-400 mt-0.5 flex-shrink-0" style="font-size:14px" />
                <p class="text-xs leading-relaxed" style="color:#6ee7b7">
                  Your account is protected with two-factor authentication.
                  Each login requires a code from your authenticator app.
                </p>
              </div>

              <div class="disable-2fa-box">
                <p class="text-xs font-semibold mb-1" style="color:#f1f5f9">Disable Two-Factor Authentication</p>
                <p class="text-xs mb-3" style="color:#64748b">
                  Enter a current code from your app to confirm. This will make your account less secure.
                </p>
                <InputText v-model="tfaCode" placeholder="000 000" maxlength="6"
                           class="w-full text-center font-mono text-xl tracking-[0.5em] mb-3"
                           @keyup.enter="disableTwoFa" />
                <small v-if="tfaError" class="text-red-400 text-xs mb-2 block">{{ tfaError }}</small>
                <Button label="Disable 2FA" icon="pi pi-shield" severity="danger"
                        class="w-full" :loading="tfaLoading"
                        :disabled="tfaCode.length !== 6" @click="disableTwoFa" />
              </div>
            </div>

          </template>
        </div>

        <!-- Session info card -->
        <div class="settings-card">
          <div class="card-header">
            <div class="card-header-icon" style="background: linear-gradient(135deg,#d97706,#f59e0b)">
              <i class="pi pi-clock" style="font-size:13px;color:white" />
            </div>
            <span class="card-header-title">Session Information</span>
          </div>

          <div class="info-rows">
            <div class="info-row">
              <span class="info-label">Token TTL</span>
              <span class="info-value">1 hour</span>
            </div>
            <div class="info-row">
              <span class="info-label">Refresh Token</span>
              <span class="status-pill pill-slate">
                <span class="pill-dot" />
                Not in Phase 1
              </span>
            </div>
            <div class="info-row">
              <span class="info-label">Session expires</span>
              <span class="info-value">{{ sessionExpiry }}</span>
            </div>
          </div>

          <div class="mt-4">
            <Button label="Sign Out" icon="pi pi-sign-out" severity="danger" outlined
                    size="small" class="w-full" @click="handleLogout" />
          </div>
        </div>

      </div>
    </div>

  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter }       from 'vue-router'
import { useAuthStore }    from '@/stores/auth'
import { meApi }           from '@/api/me'
import PageHeader          from '@/components/ui/PageHeader.vue'
import { useToast }        from 'primevue/usetoast'
import Button              from 'primevue/button'
import InputText           from 'primevue/inputtext'
import type { AdminMeResponse, Permission, AdminRole } from '@/types'

const router = useRouter()
const auth   = useAuthStore()
const toast  = useToast()

// ── Profile data ─────────────────────────────────────────────────────────────

const loading = ref(false)
const profile = ref<AdminMeResponse | null>(null)

async function load() {
  loading.value = true
  try {
    const { data } = await meApi.me()
    profile.value = data.data
  } finally {
    loading.value = false
  }
}

onMounted(load)

// ── Role display ──────────────────────────────────────────────────────────────

const ROLE_LABELS: Record<AdminRole, string> = {
  SUPER_ADMIN:      'Super Admin',
  OPERATIONS_ADMIN: 'Operations Admin',
  FINANCE_ADMIN:    'Finance Admin',
  SUPPORT_ADMIN:    'Support Admin',
  RISK_ADMIN:       'Risk Admin',
  READ_ONLY_ADMIN:  'Read Only'
}

const roleLabel = computed(() =>
  profile.value ? (ROLE_LABELS[profile.value.role] ?? profile.value.role) : ''
)

const roleBadgeCls = computed(() => {
  const m: Record<AdminRole, string> = {
    SUPER_ADMIN:      'badge-red',
    OPERATIONS_ADMIN: 'badge-blue',
    FINANCE_ADMIN:    'badge-green',
    SUPPORT_ADMIN:    'badge-violet',
    RISK_ADMIN:       'badge-amber',
    READ_ONLY_ADMIN:  'badge-slate'
  }
  return profile.value ? (m[profile.value.role] ?? 'badge-slate') : 'badge-slate'
})

// ── Permission labels ─────────────────────────────────────────────────────────

function permLabel(p: Permission): string {
  const m: Partial<Record<Permission, string>> = {
    MERCHANT_VIEW:        'View Merchants',
    MERCHANT_CREATE:      'Create Merchants',
    MERCHANT_UPDATE:      'Update Merchants',
    PROVIDER_VIEW:        'View Providers',
    PROVIDER_CREATE:      'Create Providers',
    PROVIDER_UPDATE:      'Update Providers',
    PAYMENT_VIEW:         'View Payments',
    PAYMENT_REFUND:       'Refund Payments',
    PAYMENT_MANAGE:       'Manage Payments',
    SETTLEMENT_VIEW:      'View Settlements',
    SETTLEMENT_CONFIRM:   'Confirm Settlements',
    SETTLEMENT_EXPORT:    'Export Settlements',
    RISK_RULE_VIEW:       'View Risk Rules',
    RISK_RULE_UPDATE:     'Update Risk Rules',
    DISPUTE_VIEW:         'View Disputes',
    DISPUTE_UPDATE:       'Update Disputes',
    REPORT_VIEW:          'View Reports',
    AUDIT_VIEW:           'View Audit Logs',
    COMPLIANCE_VIEW:      'View Compliance',
    ADMIN_USER_MANAGE:    'Manage Admin Users'
  }
  return m[p] ?? p
}

// ── Session expiry ────────────────────────────────────────────────────────────

const sessionExpiry = computed(() => {
  const token = auth.accessToken
  if (!token) return 'Unknown'
  try {
    const payload = JSON.parse(atob(token.split('.')[1]))
    if (!payload.exp) return 'Unknown'
    const date = new Date(payload.exp * 1000)
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  } catch {
    return 'Unknown'
  }
})

// ── 2FA management ────────────────────────────────────────────────────────────

const setupStep  = ref(0)
const tfaLoading = ref(false)
const tfaCode    = ref('')
const tfaSecret  = ref('')
const qrCode     = ref('')
const tfaError   = ref('')

async function startSetup() {
  tfaLoading.value = true
  tfaError.value = ''
  try {
    const { data } = await meApi.setup2fa()
    tfaSecret.value = data.data.secret
    qrCode.value    = data.data.qrCode
    setupStep.value = 1
  } catch {
    tfaError.value = 'Failed to generate QR code. Please try again.'
  } finally {
    tfaLoading.value = false
  }
}

async function enableTwoFa() {
  if (tfaCode.value.length !== 6) return
  tfaLoading.value = true
  tfaError.value = ''
  try {
    await meApi.enable2fa(tfaSecret.value, tfaCode.value)
    auth.totpEnabled = true
    if (profile.value) profile.value.totpEnabled = true
    cancelSetup()
    toast.add({ severity: 'success', summary: '2FA Enabled',
      detail: 'Your account is now protected with two-factor authentication.', life: 4000 })
  } catch (e: any) {
    tfaError.value = e.response?.data?.message ?? 'Invalid code. Please try again.'
  } finally {
    tfaLoading.value = false
  }
}

async function disableTwoFa() {
  if (tfaCode.value.length !== 6) return
  tfaLoading.value = true
  tfaError.value = ''
  try {
    await meApi.disable2fa(tfaCode.value)
    auth.totpEnabled = false
    if (profile.value) profile.value.totpEnabled = false
    tfaCode.value = ''
    toast.add({ severity: 'warn', summary: '2FA Disabled',
      detail: '2FA has been removed from your account.', life: 3000 })
  } catch (e: any) {
    tfaError.value = e.response?.data?.message ?? 'Invalid code.'
  } finally {
    tfaLoading.value = false
  }
}

function cancelSetup() {
  setupStep.value = 0
  qrCode.value    = ''
  tfaSecret.value = ''
  tfaCode.value   = ''
  tfaError.value  = ''
}

async function copySecret() {
  await navigator.clipboard.writeText(tfaSecret.value)
  toast.add({ severity: 'info', summary: 'Copied', detail: 'Secret key copied to clipboard', life: 2000 })
}

async function handleLogout() {
  auth.logout()
  router.push('/login')
}
</script>

<style scoped>
.settings-root {
  max-width: 900px;
}

.settings-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

@media (max-width: 768px) {
  .settings-grid { grid-template-columns: 1fr; }
}

/* ── Card ── */
.settings-card {
  background: rgba(255,255,255,0.04);
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 14px;
  padding: 20px;
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 10px;
  margin-bottom: 18px;
}

.card-header-icon {
  width: 28px;
  height: 28px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.card-header-title {
  font-size: 13px;
  font-weight: 700;
  color: #f1f5f9;
  letter-spacing: -0.01em;
}

/* ── Info rows ── */
.info-rows {
  display: flex;
  flex-direction: column;
  gap: 0;
  border: 1px solid rgba(255,255,255,0.07);
  border-radius: 10px;
  overflow: hidden;
}

.info-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 14px;
  border-bottom: 1px solid rgba(255,255,255,0.05);
}

.info-row:last-child { border-bottom: none; }

.info-label {
  font-size: 12px;
  color: #475569;
  font-weight: 500;
  flex-shrink: 0;
}

.info-value {
  font-size: 12px;
  color: #cbd5e1;
  font-weight: 600;
  text-align: right;
}

.info-value.mono {
  font-family: 'JetBrains Mono', ui-monospace, monospace;
  font-size: 11px;
  color: #a5b4fc;
}

/* ── Status pills ── */
.status-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  font-weight: 700;
  padding: 3px 10px;
  border-radius: 100px;
}

.pill-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
}

.pill-green  { background: rgba(16,185,129,0.15); color: #10b981; }
.pill-red    { background: rgba(239,68,68,0.15);  color: #ef4444; }
.pill-slate  { background: rgba(100,116,139,0.15); color: #64748b; }

/* ── Role badge ── */
.role-badge {
  display: inline-block;
  font-size: 11px;
  font-weight: 700;
  padding: 3px 10px;
  border-radius: 100px;
  margin-top: 4px;
}

.badge-red    { background: rgba(239,68,68,0.15);   color: #ef4444; }
.badge-blue   { background: rgba(59,130,246,0.15);  color: #60a5fa; }
.badge-green  { background: rgba(16,185,129,0.15);  color: #10b981; }
.badge-violet { background: rgba(139,92,246,0.15);  color: #a78bfa; }
.badge-amber  { background: rgba(245,158,11,0.15);  color: #f59e0b; }
.badge-slate  { background: rgba(100,116,139,0.15); color: #94a3b8; }

/* ── Permissions ── */
.perm-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.perm-badge {
  font-size: 11px;
  font-weight: 600;
  padding: 3px 9px;
  border-radius: 6px;
  background: rgba(99,102,241,0.12);
  color: #a5b4fc;
  border: 1px solid rgba(99,102,241,0.2);
}

/* ── Info boxes ── */
.info-box {
  display: flex;
  gap: 10px;
  padding: 12px;
  border-radius: 10px;
}

.info-box--blue  { background: rgba(59,130,246,0.08);  border: 1px solid rgba(59,130,246,0.2); }
.info-box--green { background: rgba(16,185,129,0.08); border: 1px solid rgba(16,185,129,0.2); }

/* ── 2FA Setup steps ── */
.setup-step {
  display: flex;
  gap: 14px;
}

.step-num {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: #3b82f6;
  color: white;
  font-size: 11px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  margin-top: 1px;
}

.qr-frame {
  display: flex;
  justify-content: center;
  padding: 12px;
  background: rgba(255,255,255,0.95);
  border-radius: 12px;
}

.secret-row {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.secret-copy {
  display: flex;
  align-items: center;
  gap: 8px;
  background: rgba(99,102,241,0.08);
  border: 1px solid rgba(99,102,241,0.2);
  border-radius: 8px;
  padding: 7px 10px;
}

.copy-btn {
  flex-shrink: 0;
  color: #64748b;
  transition: color 0.15s;
  background: none;
  border: none;
  cursor: pointer;
  padding: 0;
}
.copy-btn:hover { color: #a5b4fc; }

/* ── Disable 2FA box ── */
.disable-2fa-box {
  padding: 14px;
  background: rgba(239,68,68,0.04);
  border: 1px solid rgba(239,68,68,0.15);
  border-radius: 10px;
}
</style>
