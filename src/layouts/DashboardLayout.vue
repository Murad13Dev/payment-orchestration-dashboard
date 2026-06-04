<template>
  <div class="flex h-screen overflow-hidden" style="background: var(--background)">

    <!-- ── Mobile backdrop ──────────────────────────────────────────────────── -->
    <Transition name="fade">
      <div
        v-if="sidebarOpen && isMobile"
        class="fixed inset-0 bg-black/50 z-20 lg:hidden"
        @click="sidebarOpen = false"
      />
    </Transition>

    <!-- ── Sidebar ─────────────────────────────────────────────────────────── -->
    <aside
      :class="[
        'flex flex-col flex-shrink-0 transition-all duration-300 z-30',
        'max-lg:fixed max-lg:inset-y-0 max-lg:left-0',
        isMobile ? (sidebarOpen ? 'max-lg:w-64 max-lg:translate-x-0' : 'max-lg:w-64 max-lg:-translate-x-full') : '',
        !isMobile ? (sidebarOpen ? 'w-64' : 'w-16') : 'w-64'
      ]"
      style="background: var(--sidebar-bg)"
    >
      <!-- Logo -->
      <div class="flex items-center gap-3 px-4 py-5 border-b border-white/5 flex-shrink-0">
        <div class="w-8 h-8 rounded-lg bg-blue-500 flex items-center justify-center flex-shrink-0 shadow-lg">
          <i class="pi pi-credit-card text-white text-sm" />
        </div>
        <Transition name="fade">
          <div v-if="sidebarOpen" class="overflow-hidden">
            <p class="text-white font-semibold text-sm leading-tight">Payment</p>
            <p class="text-blue-400 text-xs leading-tight">Orchestration</p>
          </div>
        </Transition>
      </div>

      <!-- Nav — only sections/items the user has permission to see -->
      <nav class="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
        <template v-for="section in visibleNavSections" :key="section.label">
          <Transition name="fade">
            <p v-if="sidebarOpen"
               class="text-xs font-semibold uppercase tracking-widest px-3 pt-4 pb-1.5 first:pt-2"
               style="color: #475569">
              {{ section.label }}
            </p>
            <div v-else class="py-2 border-b border-white/5 mx-2" />
          </Transition>

          <RouterLink
            v-for="item in section.items"
            :key="item.to"
            :to="item.to"
            v-tooltip.right="(!sidebarOpen && !isMobile) ? item.label : null"
            :class="[
              'flex items-center gap-3 rounded-lg px-3 py-2.5 transition-all duration-150 group relative',
              isActive(item.to)
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-400 hover:bg-white/5 hover:text-white'
            ]"
            @click="isMobile && (sidebarOpen = false)"
          >
            <i :class="[
              'pi flex-shrink-0 text-sm',
              item.icon,
              isActive(item.to) ? 'text-white' : 'text-slate-500 group-hover:text-slate-300'
            ]" style="width:18px;text-align:center" />

            <Transition name="fade">
              <span v-if="sidebarOpen" class="text-sm font-medium flex-1 truncate">{{ item.label }}</span>
            </Transition>

            <!-- Unread badge -->
            <span v-if="item.badge && notifStore.unreadCount > 0 && sidebarOpen"
                  class="bg-red-500 text-white text-xs rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1 font-bold">
              {{ notifStore.unreadCount > 9 ? '9+' : notifStore.unreadCount }}
            </span>
            <span v-if="item.badge && notifStore.unreadCount > 0 && !sidebarOpen"
                  class="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full" />
          </RouterLink>
        </template>
      </nav>

      <!-- Logout -->
      <div class="flex-shrink-0 border-t border-white/5 p-2">
        <button
          class="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-400 hover:bg-white/5 hover:text-white transition-all duration-150 group"
          @click="handleLogout"
        >
          <i class="pi pi-sign-out text-sm flex-shrink-0 group-hover:text-red-400 transition-colors"
             style="width:18px;text-align:center" />
          <Transition name="fade">
            <span v-if="sidebarOpen" class="text-sm font-medium">Logout</span>
          </Transition>
        </button>
      </div>
    </aside>

    <!-- ── Main ────────────────────────────────────────────────────────────── -->
    <div class="flex-1 flex flex-col min-w-0 overflow-hidden">

      <!-- Top bar -->
      <header class="flex-shrink-0 flex items-center justify-between px-4 lg:px-6 py-3.5 bg-white border-b border-slate-200">
        <div class="flex items-center gap-3">
          <button
            class="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors"
            @click="sidebarOpen = !sidebarOpen"
          >
            <i :class="['pi text-base', sidebarOpen ? 'pi-align-left' : 'pi-align-right']" />
          </button>

          <div class="hidden sm:flex items-center gap-2 text-sm">
            <span class="text-slate-400 font-medium">Admin</span>
            <i class="pi pi-angle-right text-slate-300 text-xs" />
            <span class="text-slate-700 font-semibold truncate max-w-[200px]">{{ pageTitle }}</span>
          </div>
          <span class="sm:hidden text-slate-700 font-semibold text-sm truncate max-w-[180px]">{{ pageTitle }}</span>
        </div>

        <div class="flex items-center gap-1.5">
          <!-- Notification bell -->
          <RouterLink
            to="/notifications"
            class="relative w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors"
          >
            <i class="pi pi-bell text-sm" />
            <span v-if="notifStore.unreadCount > 0"
                  class="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white" />
          </RouterLink>

          <!-- User avatar — click to open Security dialog -->
          <button
            class="flex items-center gap-2 pl-2 ml-1 border-l border-slate-200 hover:opacity-80 transition-opacity"
            v-tooltip.bottom="'Profile & Security'"
            @click="showSecurity = true"
          >
            <div class="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-xs font-bold shadow-sm">
              {{ auth.initials }}
            </div>
            <div class="hidden md:block text-left">
              <p class="text-xs font-semibold text-slate-700 leading-tight max-w-[120px] truncate">
                {{ auth.userEmail ?? 'Admin' }}
              </p>
              <p class="text-xs text-slate-400 leading-tight flex items-center gap-1">
                {{ auth.roleLabel }}
                <i v-if="auth.totpEnabled" class="pi pi-shield text-emerald-500" style="font-size:10px" />
              </p>
            </div>
          </button>
        </div>
      </header>

      <!-- ── Security / Profile dialog ────────────────────────────────────── -->
      <Dialog v-model:visible="showSecurity" header="Profile & Security"
              :modal="true" :style="{ width: '420px' }" :draggable="false">
        <div class="pt-2 space-y-5">

          <!-- Profile info -->
          <div class="flex items-center gap-3 p-4 bg-slate-50 rounded-xl">
            <div class="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-base font-bold shadow-sm flex-shrink-0">
              {{ auth.initials }}
            </div>
            <div>
              <p class="font-semibold text-slate-800">{{ auth.userEmail }}</p>
              <p class="text-sm text-slate-500">{{ auth.roleLabel }}</p>
            </div>
          </div>

          <!-- 2FA section -->
          <div class="border border-slate-200 rounded-xl p-4">
            <div class="flex items-center justify-between mb-3">
              <div class="flex items-center gap-2">
                <i class="pi pi-shield text-slate-500" />
                <span class="font-semibold text-slate-700 text-sm">Two-Factor Authentication</span>
              </div>
              <span :class="[
                'text-xs font-bold px-2 py-0.5 rounded-full',
                auth.totpEnabled ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'
              ]">{{ auth.totpEnabled ? 'ENABLED' : 'DISABLED' }}</span>
            </div>

            <!-- 2FA disabled → setup flow -->
            <div v-if="!auth.totpEnabled">
              <p class="text-xs text-slate-500 mb-3">
                Add an extra layer of security. Scan the QR code with Google Authenticator or Authy.
              </p>

              <!-- Step 1: generate QR -->
              <div v-if="!qrCode">
                <Button label="Set up 2FA" icon="pi pi-qrcode" size="small"
                        :loading="tfaLoading" @click="setupTwoFa" />
              </div>

              <!-- Step 2: show QR + verify -->
              <div v-else class="space-y-3">
                <div class="flex flex-col items-center gap-3 p-3 bg-white border border-slate-200 rounded-xl">
                  <p class="text-xs text-slate-500 text-center">Scan with your authenticator app</p>
                  <img :src="qrCode" alt="2FA QR Code" class="w-40 h-40" />
                  <div class="flex items-center gap-1.5">
                    <code class="text-xs text-slate-400 bg-slate-50 px-2 py-1 rounded select-all">{{ tfaSecret }}</code>
                    <Button icon="pi pi-copy" text rounded size="small"
                            v-tooltip="'Copy secret'"
                            @click="copySecret" />
                  </div>
                </div>
                <div>
                  <label class="block text-xs font-medium text-slate-600 mb-1">Enter 6-digit code to verify</label>
                  <div class="flex gap-2">
                    <InputText v-model="tfaCode" placeholder="000000" maxlength="6"
                               class="flex-1 text-center font-mono tracking-widest text-lg"
                               @keyup.enter="enableTwoFa" />
                    <Button label="Verify & Enable" :loading="tfaLoading"
                            :disabled="tfaCode.length !== 6"
                            @click="enableTwoFa" />
                  </div>
                  <small v-if="tfaError" class="text-red-500 text-xs mt-1 block">{{ tfaError }}</small>
                </div>
                <Button label="Cancel setup" severity="secondary" text size="small"
                        @click="cancelSetup" />
              </div>
            </div>

            <!-- 2FA enabled → disable flow -->
            <div v-else>
              <p class="text-xs text-slate-500 mb-3">
                2FA is active. Enter a code from your authenticator app to disable it.
              </p>
              <div class="flex gap-2">
                <InputText v-model="tfaCode" placeholder="000000" maxlength="6"
                           class="flex-1 text-center font-mono tracking-widest text-lg"
                           @keyup.enter="disableTwoFa" />
                <Button label="Disable" severity="danger" :loading="tfaLoading"
                        :disabled="tfaCode.length !== 6"
                        @click="disableTwoFa" />
              </div>
              <small v-if="tfaError" class="text-red-500 text-xs mt-1 block">{{ tfaError }}</small>
            </div>
          </div>

          <!-- Logout -->
          <Button label="Sign Out" icon="pi pi-sign-out" severity="secondary"
                  class="w-full" @click="handleLogout" />
        </div>
      </Dialog>

      <!-- Page content -->
      <main class="flex-1 overflow-y-auto">
        <div class="p-4 lg:p-6 max-w-screen-2xl mx-auto">
          <RouterView v-slot="{ Component }">
            <Transition name="slide-up" mode="out-in">
              <component :is="Component" :key="route.fullPath" />
            </Transition>
          </RouterView>
        </div>
      </main>
    </div>

  </div>
</template>

<script setup lang="ts">
import { computed, ref, onMounted, onUnmounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore }        from '@/stores/auth'
import { useNotificationStore } from '@/stores/notifications'
import { usePermission }       from '@/composables/usePermission'
import { useToast }            from 'primevue/usetoast'
import { meApi }               from '@/api/me'
import Dialog                  from 'primevue/dialog'
import InputText               from 'primevue/inputtext'
import Button                  from 'primevue/button'
import type { Permission }     from '@/types'

const route  = useRoute()
const router = useRouter()
const auth   = useAuthStore()
const toast  = useToast()
const { can } = usePermission()

// ── Security dialog ───────────────────────────────────────────────────────────

const showSecurity = ref(false)
const tfaLoading   = ref(false)
const tfaCode      = ref('')
const tfaSecret    = ref('')
const qrCode       = ref('')
const tfaError     = ref('')

watch(showSecurity, open => {
  if (!open) cancelSetup()
})

async function setupTwoFa() {
  tfaLoading.value = true
  tfaError.value   = ''
  try {
    const { data } = await meApi.setup2fa()
    tfaSecret.value = data.data.secret
    qrCode.value    = data.data.qrCode
  } catch {
    tfaError.value = 'Failed to generate QR code. Please try again.'
  } finally {
    tfaLoading.value = false
  }
}

async function enableTwoFa() {
  if (tfaCode.value.length !== 6) return
  tfaLoading.value = true
  tfaError.value   = ''
  try {
    await meApi.enable2fa(tfaSecret.value, tfaCode.value)
    auth.totpEnabled = true
    cancelSetup()
    toast.add({ severity: 'success', summary: '2FA Enabled', detail: 'Your account is now protected with two-factor authentication.', life: 4000 })
  } catch (e: any) {
    tfaError.value = e.response?.data?.message ?? 'Invalid code. Please try again.'
  } finally {
    tfaLoading.value = false
  }
}

async function disableTwoFa() {
  if (tfaCode.value.length !== 6) return
  tfaLoading.value = true
  tfaError.value   = ''
  try {
    await meApi.disable2fa(tfaCode.value)
    auth.totpEnabled = false
    tfaCode.value    = ''
    toast.add({ severity: 'info', summary: '2FA Disabled', detail: '2FA has been removed from your account.', life: 3000 })
  } catch (e: any) {
    tfaError.value = e.response?.data?.message ?? 'Invalid code.'
  } finally {
    tfaLoading.value = false
  }
}

function cancelSetup() {
  qrCode.value    = ''
  tfaSecret.value = ''
  tfaCode.value   = ''
  tfaError.value  = ''
}

async function copySecret() {
  await navigator.clipboard.writeText(tfaSecret.value)
  toast.add({ severity: 'info', summary: 'Copied', detail: 'Secret key copied to clipboard', life: 2000 })
}

// ── Responsive sidebar ──────────────────────────────────────────────────────

const isMobile    = ref(false)
const sidebarOpen = ref(true)

function checkMobile() {
  isMobile.value = window.innerWidth < 1024
  sidebarOpen.value = !isMobile.value
}

const notifStore = useNotificationStore()
let notifInterval = 0

onMounted(() => {
  checkMobile()
  window.addEventListener('resize', checkMobile)
  notifStore.fetchCount()
  notifInterval = window.setInterval(() => notifStore.fetchCount(), 60_000)
})

onUnmounted(() => {
  window.removeEventListener('resize', checkMobile)
  clearInterval(notifInterval)
})

watch(() => route.path, () => {
  if (isMobile.value) sidebarOpen.value = false
})

// ── Navigation definition with permission guards ─────────────────────────────

type NavItem = {
  to: string
  icon: string
  label: string
  badge: boolean
  permission?: Permission
}

type NavSection = {
  label: string
  items: NavItem[]
}

const navSections: NavSection[] = [
  {
    label: 'Overview',
    items: [
      { to: '/dashboard',     icon: 'pi-home',  label: 'Dashboard',     badge: false },
      { to: '/notifications', icon: 'pi-bell',  label: 'Notifications', badge: true, permission: 'PAYMENT_VIEW' }
    ]
  },
  {
    label: 'Configuration',
    items: [
      { to: '/business-entities', icon: 'pi-building',    label: 'Entities',   badge: false, permission: 'MERCHANT_VIEW' },
      { to: '/terminals',         icon: 'pi-tablet',      label: 'Terminals',  badge: false, permission: 'PROVIDER_VIEW' },
      { to: '/shops',             icon: 'pi-shopping-bag',label: 'Shops',      badge: false, permission: 'MERCHANT_VIEW' },
      { to: '/audit-logs',        icon: 'pi-history',     label: 'Audit Logs', badge: false, permission: 'AUDIT_VIEW'        },
      { to: '/admin-users',       icon: 'pi-users',       label: 'Admin Users',badge: false, permission: 'ADMIN_USER_MANAGE' },
      { to: '/backup',            icon: 'pi-database',    label: 'Backup',     badge: false, permission: 'COMPLIANCE_VIEW'   }
    ]
  },
  {
    label: 'Payments',
    items: [
      { to: '/payments',    icon: 'pi-credit-card', label: 'Payments',    badge: false, permission: 'PAYMENT_VIEW' },
      { to: '/settlements', icon: 'pi-money-bill',  label: 'Settlements', badge: false, permission: 'SETTLEMENT_VIEW' },
      { to: '/disputes',    icon: 'pi-shield',      label: 'Disputes',    badge: false, permission: 'DISPUTE_VIEW' }
    ]
  },
  {
    label: 'Operations',
    items: [
      { to: '/operations',     icon: 'pi-wrench',     label: 'Manual Ops',     badge: false, permission: 'PAYMENT_VIEW'     },
      { to: '/incidents',     icon: 'pi-bell',       label: 'Incidents',      badge: false, permission: 'PAYMENT_VIEW'     },
      { to: '/consistency',   icon: 'pi-check-square', label: 'Consistency',  badge: false, permission: 'REPORT_VIEW'     },
      { to: '/release',       icon: 'pi-code',       label: 'Release',        badge: false, permission: 'COMPLIANCE_VIEW' },
      { to: '/reconciliation', icon: 'pi-file-excel', label: 'Reconciliation', badge: false, permission: 'SETTLEMENT_VIEW' },
      { to: '/reports',        icon: 'pi-chart-bar',  label: 'Reports',        badge: false, permission: 'REPORT_VIEW'    },
      { to: '/risk',           icon: 'pi-lock',       label: 'Risk',           badge: false, permission: 'RISK_RULE_VIEW' }
    ]
  }
]

// Filter sections and items based on current user's permissions
const visibleNavSections = computed(() =>
  navSections
    .map(s => ({
      ...s,
      items: s.items.filter(i => !i.permission || can(i.permission))
    }))
    .filter(s => s.items.length > 0)
)

// ── Route helpers ─────────────────────────────────────────────────────────────

const routeLabels: Record<string, string> = {
  dashboard: 'Dashboard', 'business-entities': 'Business Entities',
  terminals: 'Terminals', shops: 'Shops', 'shop-detail': 'Shop Detail',
  'audit-logs': 'Audit Logs', 'admin-users': 'Admin Users', backup: 'Backup Status',
  incidents: 'Incidents', consistency: 'Financial Consistency', release: 'Release',
  payments: 'Payments', 'payment-detail': 'Payment Detail',
  settlements: 'Settlements', reconciliation: 'Reconciliation',
  reports: 'Reports', risk: 'Risk Management', disputes: 'Disputes',
  notifications: 'Notifications',
  operations: 'Manual Operations'
}

const pageTitle = computed(() => routeLabels[route.name as string] ?? '')

function isActive(to: string) {
  return route.path === to || (to !== '/' && route.path.startsWith(to + '/'))
}

async function handleLogout() {
  auth.logout()
  router.push('/login')
}
</script>
