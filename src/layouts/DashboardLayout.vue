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
        !isMobile ? (sidebarOpen ? 'w-64' : 'w-[60px]') : 'w-64'
      ]"
      class="sidebar-root"
    >
      <!-- ── Logo ── -->
      <!-- Collapsed: bütün logo sahəsi klik ilə açılır -->
      <!-- Expanded: normal, sağda collapse düyməsi -->
      <div class="sidebar-logo" :class="!sidebarOpen ? 'sidebar-logo--clickable' : ''"
           @click="!sidebarOpen && (sidebarOpen = true)">
        <div class="sidebar-logo-icon">
          <i class="pi pi-bolt" style="font-size:15px" />
        </div>
        <Transition name="fade">
          <div v-if="sidebarOpen" class="sidebar-logo-text">
            <span class="sidebar-logo-name">PayOrch</span>
            <span class="sidebar-logo-sub">Admin Console</span>
          </div>
        </Transition>
        <Transition name="fade">
          <button v-if="sidebarOpen" class="sidebar-collapse-btn"
                  @click.stop="sidebarOpen = false">
            <i class="pi pi-chevron-left" style="font-size:11px" />
          </button>
        </Transition>
      </div>

      <!-- ── Nav ── -->
      <nav class="sidebar-nav">
        <template v-for="section in visibleNavSections" :key="section.label">

          <!-- Section header (expanded mode) -->
          <button v-if="sidebarOpen" class="sidebar-section-btn" @click="toggleSection(section.label)">
            <span class="sidebar-section-label">{{ section.label }}</span>
            <i :class="['pi sidebar-section-chevron', expandedSections.has(section.label) ? 'pi-chevron-down' : 'pi-chevron-right']" />
          </button>

          <!-- Divider (collapsed mode) -->
          <div v-else class="sidebar-divider" />

          <!-- Items -->
          <div v-show="!sidebarOpen || expandedSections.has(section.label)">
            <RouterLink
              v-for="item in section.items"
              :key="item.to"
              :to="item.to"
              v-tooltip.right="(!sidebarOpen && !isMobile) ? item.label : null"
              :class="['sidebar-item', sidebarOpen ? 'sidebar-item--expanded' : 'sidebar-item--collapsed', isActive(item.to) ? 'sidebar-item--active' : '']"
              @click="isMobile && (sidebarOpen = false)"
            >
              <!-- Active indicator bar -->
              <span v-if="isActive(item.to) && sidebarOpen" class="sidebar-active-bar" />

              <i :class="['pi sidebar-item-icon', item.icon]" />
              <span v-if="sidebarOpen" class="sidebar-item-label">{{ item.label }}</span>

              <!-- Badge -->
              <span v-if="item.badge && notifStore.unreadCount > 0 && sidebarOpen" class="sidebar-badge">
                {{ notifStore.unreadCount > 9 ? '9+' : notifStore.unreadCount }}
              </span>
              <span v-if="item.badge && notifStore.unreadCount > 0 && !sidebarOpen" class="sidebar-badge-dot" />
            </RouterLink>
          </div>

        </template>
      </nav>

      <!-- ── Footer ── -->
      <div class="sidebar-footer">
        <button class="sidebar-logout" @click="handleLogout">
          <i class="pi pi-sign-out sidebar-item-icon" />
          <span v-if="sidebarOpen" class="sidebar-item-label">Sign out</span>
        </button>
      </div>
    </aside>

    <!-- ── Main ────────────────────────────────────────────────────────────── -->
    <div class="flex-1 flex flex-col min-w-0 overflow-hidden">

      <!-- Top bar -->
      <header class="flex-shrink-0 flex items-center justify-between px-4 lg:px-6 py-3 bg-white border-b border-slate-100 shadow-sm">
        <div class="flex items-center gap-3">
          <button v-if="isMobile"
            class="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 transition-colors"
            @click="sidebarOpen = !sidebarOpen"
          >
            <i class="pi pi-bars text-sm" />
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

          <!-- Profile button -->
          <button
            class="group relative flex items-center gap-2.5 ml-2 pl-1 pr-3 py-1 rounded-full transition-all duration-200 outline-none"
            style="border: 1.5px solid #e2e8f0; background: white;"
            @mouseenter="e => (e.currentTarget as HTMLElement).style.borderColor = '#bfdbfe'"
            @mouseleave="e => (e.currentTarget as HTMLElement).style.borderColor = '#e2e8f0'"
            @click="showSecurity = true"
          >
            <!-- Avatar circle — SVG based to bypass all CSS conflicts -->
            <div class="relative flex-shrink-0">
              <svg width="30" height="30" viewBox="0 0 30 30">
                <defs>
                  <linearGradient id="avatarGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" style="stop-color:#3b82f6" />
                    <stop offset="100%" style="stop-color:#6366f1" />
                  </linearGradient>
                </defs>
                <circle cx="15" cy="15" r="15" fill="url(#avatarGrad)" />
                <text
                  x="15" y="15"
                  text-anchor="middle"
                  dominant-baseline="central"
                  fill="white"
                  font-size="13"
                  font-weight="700"
                  font-family="system-ui, -apple-system, sans-serif"
                >{{ auth.initials }}</text>
              </svg>
              <!-- 2FA badge -->
              <span v-if="auth.totpEnabled"
                    class="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white flex items-center justify-center"
                    style="background: #10b981">
                <svg width="7" height="7" viewBox="0 0 24 24" fill="white">
                  <path d="M12 2L4 5v6c0 5.25 3.4 10.15 8 11.35C16.6 21.15 20 16.25 20 11V5L12 2z"/>
                </svg>
              </span>
            </div>

            <!-- Email + role -->
            <div class="hidden md:flex flex-col min-w-0 text-left">
              <span class="text-xs font-semibold leading-tight truncate max-w-[108px]"
                    style="color: #1e293b">
                {{ auth.userEmail ?? 'Admin' }}
              </span>
              <span class="text-[10px] font-semibold leading-tight" :style="roleColorStyle">
                {{ auth.roleLabel }}
              </span>
            </div>

            <!-- Chevron -->
            <svg class="hidden md:block flex-shrink-0 transition-transform duration-200"
                 :style="showSecurity ? 'transform:rotate(180deg)' : ''"
                 width="12" height="12" viewBox="0 0 24 24" fill="none">
              <path d="M6 9l6 6 6-6" stroke="#94a3b8" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </button>
        </div>
      </header>

      <!-- ── Security / Profile dialog ────────────────────────────────────── -->
      <Dialog v-model:visible="showSecurity"
              :modal="true" :style="{ width: '400px' }"
              :draggable="false" :show-header="false"
              :pt="{ content: { style: 'padding:0; border-radius: 16px; overflow:hidden' } }">

        <!-- Custom header: gradient banner + avatar -->
        <div class="relative">
          <!-- Banner -->
          <div class="h-20 bg-gradient-to-r from-blue-600 via-blue-500 to-indigo-600" />

          <!-- Close button -->
          <button
            class="absolute top-3 right-3 w-8 h-8 rounded-full flex items-center justify-center transition-all duration-150"
            style="background: rgba(255,255,255,0.15)"
            @mouseenter="e => (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.25)'"
            @mouseleave="e => (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.15)'"
            @click="showSecurity = false"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
              <path d="M18 6L6 18M6 6l12 12" stroke="white" stroke-width="2.5" stroke-linecap="round"/>
            </svg>
          </button>

          <!-- Avatar (overlapping banner) — SVG to avoid CSS conflicts -->
          <div class="absolute left-1/2 -translate-x-1/2 -bottom-8">
            <div class="relative">
              <svg width="64" height="64" viewBox="0 0 64 64" style="filter: drop-shadow(0 4px 12px rgba(0,0,0,0.25))">
                <defs>
                  <linearGradient id="dialogAvatarGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" style="stop-color:#3b82f6" />
                    <stop offset="100%" style="stop-color:#6366f1" />
                  </linearGradient>
                </defs>
                <circle cx="32" cy="32" r="30" fill="white" />
                <circle cx="32" cy="32" r="27" fill="url(#dialogAvatarGrad)" />
                <text
                  x="32" y="32"
                  text-anchor="middle"
                  dominant-baseline="central"
                  fill="white"
                  font-size="26"
                  font-weight="800"
                  font-family="system-ui, -apple-system, sans-serif"
                >{{ auth.initials }}</text>
              </svg>
              <!-- 2FA badge -->
              <div v-if="auth.totpEnabled"
                   class="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full border-2 border-white flex items-center justify-center"
                   style="background: #10b981">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="white">
                  <path d="M12 2L4 5v6c0 5.25 3.4 10.15 8 11.35C16.6 21.15 20 16.25 20 11V5L12 2z"/>
                </svg>
              </div>
            </div>
          </div>
        </div>

        <!-- Content -->
        <div class="px-5 pb-5 pt-12">

          <!-- Name & role -->
          <div class="text-center mb-5">
            <p class="font-bold text-slate-800 text-base">{{ auth.userEmail }}</p>
            <span :class="['inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full mt-1', roleBadgeCls]">
              {{ auth.roleLabel }}
            </span>
          </div>

          <!-- ── 2FA Card ───────────────────────────────────────────────────── -->
          <div class="rounded-2xl border border-slate-200 overflow-hidden mb-4">

            <!-- Header -->
            <div class="flex items-center justify-between px-4 py-3 bg-slate-50 border-b border-slate-200">
              <div class="flex items-center gap-2">
                <div :class="['w-6 h-6 rounded-lg flex items-center justify-center',
                               auth.totpEnabled ? 'bg-emerald-100' : 'bg-slate-200']">
                  <i :class="['pi pi-shield text-xs',
                               auth.totpEnabled ? 'text-emerald-600' : 'text-slate-500']" />
                </div>
                <span class="text-sm font-semibold text-slate-700">Two-Factor Auth</span>
              </div>
              <div :class="['flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full',
                             auth.totpEnabled ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500']">
                <span :class="['w-1.5 h-1.5 rounded-full', auth.totpEnabled ? 'bg-emerald-500' : 'bg-slate-400']" />
                {{ auth.totpEnabled ? 'Active' : 'Inactive' }}
              </div>
            </div>

            <!-- Body -->
            <div class="p-4">

              <!-- Not enabled: setup -->
              <div v-if="!auth.totpEnabled">
                <div v-if="!qrCode">
                  <p class="text-xs text-slate-500 mb-3 leading-relaxed">
                    Protect your account with Google Authenticator, Authy or any TOTP app.
                  </p>
                  <Button label="Enable 2FA" icon="pi pi-shield" class="w-full"
                          :loading="tfaLoading" @click="setupTwoFa" />
                </div>

                <div v-else class="space-y-4">
                  <!-- Step 1 -->
                  <div class="flex items-start gap-3">
                    <span class="w-5 h-5 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center flex-shrink-0 mt-0.5">1</span>
                    <div class="flex-1">
                      <p class="text-xs font-semibold text-slate-700 mb-2">Scan QR code with your app</p>
                      <div class="flex flex-col items-center gap-2 p-3 bg-white border border-slate-200 rounded-xl">
                        <img :src="qrCode" alt="QR Code" class="w-36 h-36 rounded-lg" />
                        <div class="flex items-center gap-1.5 text-[10px] text-slate-400 bg-slate-50 px-2 py-1 rounded-lg w-full justify-center">
                          <code class="select-all truncate max-w-[200px]">{{ tfaSecret }}</code>
                          <button class="flex-shrink-0 hover:text-blue-500 transition-colors" @click="copySecret">
                            <i class="pi pi-copy" style="font-size:10px" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  <!-- Step 2 -->
                  <div class="flex items-start gap-3">
                    <span class="w-5 h-5 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center flex-shrink-0 mt-0.5">2</span>
                    <div class="flex-1">
                      <p class="text-xs font-semibold text-slate-700 mb-2">Enter the 6-digit code</p>
                      <InputText v-model="tfaCode" placeholder="000  000" maxlength="6"
                                 class="w-full text-center font-mono tracking-[0.5em] text-xl"
                                 @keyup.enter="enableTwoFa" />
                      <small v-if="tfaError" class="text-red-500 text-xs mt-1 block">{{ tfaError }}</small>
                    </div>
                  </div>

                  <div class="flex gap-2 pt-1">
                    <Button label="Cancel" severity="secondary" text size="small" class="flex-1" @click="cancelSetup" />
                    <Button label="Verify & Activate" class="flex-1" :loading="tfaLoading"
                            :disabled="tfaCode.length !== 6" @click="enableTwoFa" />
                  </div>
                </div>
              </div>

              <!-- Enabled: disable -->
              <div v-else>
                <p class="text-xs text-slate-500 mb-3 leading-relaxed">
                  Enter a code from your authenticator app to disable 2FA.
                </p>
                <InputText v-model="tfaCode" placeholder="000  000" maxlength="6"
                           class="w-full text-center font-mono tracking-[0.5em] text-xl mb-3"
                           @keyup.enter="disableTwoFa" />
                <small v-if="tfaError" class="text-red-500 text-xs mb-2 block">{{ tfaError }}</small>
                <Button label="Disable 2FA" icon="pi pi-shield" severity="danger"
                        class="w-full" :loading="tfaLoading"
                        :disabled="tfaCode.length !== 6" @click="disableTwoFa" />
              </div>

            </div>
          </div>

          <!-- Sign out -->
          <button
            class="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:text-red-600 hover:bg-red-50 border border-slate-200 hover:border-red-200 transition-all duration-150"
            @click="handleLogout"
          >
            <i class="pi pi-sign-out text-sm" />
            Sign out
          </button>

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

// ── Role color for topbar pill ────────────────────────────────────────────────

const roleColor = computed(() => {
  const m: Record<string, string> = {
    SUPER_ADMIN:      'text-red-500',
    OPERATIONS_ADMIN: 'text-blue-500',
    FINANCE_ADMIN:    'text-emerald-600',
    SUPPORT_ADMIN:    'text-violet-500',
    RISK_ADMIN:       'text-amber-600',
    READ_ONLY_ADMIN:  'text-slate-400'
  }
  return m[auth.userRole ?? ''] ?? 'text-slate-400'
})

const roleColorStyle = computed(() => {
  const m: Record<string, string> = {
    SUPER_ADMIN:      '#ef4444',
    OPERATIONS_ADMIN: '#3b82f6',
    FINANCE_ADMIN:    '#059669',
    SUPPORT_ADMIN:    '#8b5cf6',
    RISK_ADMIN:       '#d97706',
    READ_ONLY_ADMIN:  '#94a3b8'
  }
  return `color: ${m[auth.userRole ?? ''] ?? '#94a3b8'}`
})

const roleBadgeCls = computed(() => {
  const m: Record<string, string> = {
    SUPER_ADMIN:      'bg-red-50 text-red-600',
    OPERATIONS_ADMIN: 'bg-blue-50 text-blue-600',
    FINANCE_ADMIN:    'bg-emerald-50 text-emerald-700',
    SUPPORT_ADMIN:    'bg-violet-50 text-violet-600',
    RISK_ADMIN:       'bg-amber-50 text-amber-700',
    READ_ONLY_ADMIN:  'bg-slate-100 text-slate-500'
  }
  return m[auth.userRole ?? ''] ?? 'bg-slate-100 text-slate-500'
})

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
  folderIcon: string
  folderColor: string   // Tailwind bg class
  defaultExpanded: boolean
  items: NavItem[]
}

const navSections: NavSection[] = [
  {
    label: 'Overview',
    folderIcon: 'pi-home',
    folderColor: 'bg-slate-600',
    defaultExpanded: true,
    items: [
      { to: '/dashboard',     icon: 'pi-home',  label: 'Dashboard',     badge: false },
      { to: '/notifications', icon: 'pi-bell',  label: 'Notifications', badge: true, permission: 'PAYMENT_VIEW' }
    ]
  },
  {
    label: 'Configuration',
    folderIcon: 'pi-sliders-h',
    folderColor: 'bg-blue-600',
    defaultExpanded: true,
    items: [
      { to: '/business-entities', icon: 'pi-building',    label: 'Merchants & Providers', badge: false, permission: 'MERCHANT_VIEW' },
      { to: '/terminals',         icon: 'pi-tablet',      label: 'PSP Terminals',         badge: false, permission: 'PROVIDER_VIEW' },
      { to: '/shops',             icon: 'pi-shopping-bag',label: 'Shops',                 badge: false, permission: 'MERCHANT_VIEW' },
    ]
  },
  {
    label: 'Payments',
    folderIcon: 'pi-credit-card',
    folderColor: 'bg-emerald-600',
    defaultExpanded: true,
    items: [
      { to: '/payments',    icon: 'pi-credit-card',          label: 'Payments',    badge: false, permission: 'PAYMENT_VIEW'    },
      { to: '/settlements', icon: 'pi-money-bill',           label: 'Settlements', badge: false, permission: 'SETTLEMENT_VIEW' },
      { to: '/disputes',    icon: 'pi-shield',               label: 'Disputes',    badge: false, permission: 'DISPUTE_VIEW'    },
      { to: '/operations',  icon: 'pi-wrench',               label: 'Manual Ops',  badge: false, permission: 'PAYMENT_VIEW'    },
    ]
  },
  {
    label: 'Finance',
    folderIcon: 'pi-chart-line',
    folderColor: 'bg-teal-600',
    defaultExpanded: false,
    items: [
      { to: '/reconciliation', icon: 'pi-file-excel', label: 'Reconciliation', badge: false, permission: 'SETTLEMENT_VIEW' },
      { to: '/reports',        icon: 'pi-chart-bar',  label: 'Reports',        badge: false, permission: 'REPORT_VIEW'     },
    ]
  },
  {
    label: 'Risk & Compliance',
    folderIcon: 'pi-lock',
    folderColor: 'bg-amber-600',
    defaultExpanded: false,
    items: [
      { to: '/risk',        icon: 'pi-lock',                  label: 'Risk Rules',  badge: false, permission: 'RISK_RULE_VIEW'  },
      { to: '/incidents',   icon: 'pi-exclamation-triangle',  label: 'Incidents',   badge: false, permission: 'PAYMENT_VIEW'    },
      { to: '/consistency', icon: 'pi-check-square',          label: 'Consistency', badge: false, permission: 'REPORT_VIEW'     },
      { to: '/release',     icon: 'pi-code',                  label: 'Release',     badge: false, permission: 'COMPLIANCE_VIEW' },
    ]
  },
  {
    label: 'System',
    folderIcon: 'pi-cog',
    folderColor: 'bg-violet-600',
    defaultExpanded: true,
    items: [
      { to: '/admin-users', icon: 'pi-users',    label: 'Admin Users', badge: false, permission: 'ADMIN_USER_MANAGE' },
      { to: '/audit-logs',  icon: 'pi-history',  label: 'Audit Logs',  badge: false, permission: 'AUDIT_VIEW'        },
      { to: '/backup',      icon: 'pi-database', label: 'Backup',      badge: false, permission: 'COMPLIANCE_VIEW'   },
    ]
  }
]

// ── Section expand/collapse (persisted to localStorage) ──────────────────────

const STORAGE_KEY = 'nav_expanded_sections'

function loadExpandedSections(): Set<string> {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) return new Set(JSON.parse(saved))
  } catch {}
  return new Set(navSections.filter(s => s.defaultExpanded).map(s => s.label))
}

const expandedSections = ref<Set<string>>(loadExpandedSections())

function toggleSection(label: string) {
  const next = new Set(expandedSections.value)
  if (next.has(label)) next.delete(label)
  else next.add(label)
  expandedSections.value = next
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify([...next])) } catch {}
}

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
  'api-keys': 'API Keys', 'merchant-detail': 'Merchant Detail', 'provider-detail': 'Provider Detail',
  'terminal-detail': 'Terminal Detail', 'connector-detail': 'Connector Detail',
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

<style scoped>
/* ── Sidebar root ─────────────────────────────────────────────────────────── */
.sidebar-root {
  background: #111827;
  border-right: 1px solid rgba(255,255,255,0.04);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

/* ── Logo area ────────────────────────────────────────────────────────────── */
.sidebar-logo {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 16px 12px;
  border-bottom: 1px solid rgba(255,255,255,0.05);
  flex-shrink: 0;
}

.sidebar-logo-icon {
  width: 34px;
  height: 34px;
  border-radius: 8px;
  background: linear-gradient(135deg, #3b82f6 0%, #6366f1 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  flex-shrink: 0;
  box-shadow: 0 4px 12px rgba(99,102,241,0.4);
}

.sidebar-logo-text {
  flex: 1;
  overflow: hidden;
}
.sidebar-logo-name {
  display: block;
  color: #f1f5f9;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.2;
}
.sidebar-logo-sub {
  display: block;
  color: #475569;
  font-size: 10px;
  letter-spacing: 0.03em;
  text-transform: uppercase;
  line-height: 1.2;
  margin-top: 1px;
}

/* Collapsed: logo sahəsi klik ilə açılır */
.sidebar-logo--clickable {
  cursor: pointer;
  transition: background 0.15s;
}
.sidebar-logo--clickable:hover {
  background: rgba(255,255,255,0.05);
}
.sidebar-logo--clickable:hover .sidebar-logo-icon {
  box-shadow: 0 4px 16px rgba(99,102,241,0.6);
}

/* Collapse button (expanded rejimdə) */
.sidebar-collapse-btn {
  width: 22px;
  height: 22px;
  border-radius: 6px;
  background: rgba(255,255,255,0.05);
  border: none;
  color: #475569;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.15s, color 0.15s;
  flex-shrink: 0;
}
.sidebar-collapse-btn:hover { background: rgba(255,255,255,0.1); color: #94a3b8; }

/* ── Nav ──────────────────────────────────────────────────────────────────── */
.sidebar-nav {
  flex: 1;
  overflow-y: auto;
  padding: 8px 8px;
  scrollbar-width: none;
}
.sidebar-nav::-webkit-scrollbar { display: none; }

/* ── Section headers ─────────────────────────────────────────────────────── */
.sidebar-section-btn {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 6px;
  background: none;
  border: none;
  cursor: pointer;
  padding: 5px 8px;
  margin-top: 10px;
  margin-bottom: 2px;
  border-radius: 6px;
  transition: background 0.15s;
}
.sidebar-section-btn:hover { background: rgba(255,255,255,0.04); }

.sidebar-section-label {
  flex: 1;
  text-align: left;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #334155;
}

.sidebar-section-chevron {
  font-size: 9px;
  color: #1e293b;
  transition: transform 0.2s;
}

.sidebar-divider {
  height: 1px;
  background: rgba(255,255,255,0.05);
  margin: 10px 6px;
}

/* ── Nav items ────────────────────────────────────────────────────────────── */
.sidebar-item {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 7px 10px;
  border-radius: 7px;
  margin-bottom: 1px;
  text-decoration: none;
  cursor: pointer;
  border: none;
  background: none;
  width: 100%;
  transition: background 0.15s, color 0.15s;
  position: relative;
  overflow: hidden;
}

.sidebar-item--expanded { padding-left: 28px; }
.sidebar-item--collapsed { justify-content: center; padding: 9px 0; }

/* Default state */
.sidebar-item:not(.sidebar-item--active) {
  color: #64748b;
}
.sidebar-item:not(.sidebar-item--active):hover {
  background: rgba(255,255,255,0.05);
  color: #cbd5e1;
}

/* Active state */
.sidebar-item--active {
  background: rgba(59,130,246,0.12);
  color: #93c5fd;
}
.sidebar-item--active .sidebar-item-icon { color: #60a5fa; }
.sidebar-item--active .sidebar-item-label { color: #bfdbfe; font-weight: 500; }

/* Active left bar */
.sidebar-active-bar {
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 3px;
  height: 18px;
  background: #3b82f6;
  border-radius: 0 3px 3px 0;
}

.sidebar-item-icon {
  font-size: 13px;
  flex-shrink: 0;
  width: 14px;
  text-align: center;
}

.sidebar-item-label {
  font-size: 13px;
  flex: 1;
  truncate: true;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  letter-spacing: -0.01em;
}

/* ── Badge ────────────────────────────────────────────────────────────────── */
.sidebar-badge {
  background: #ef4444;
  color: white;
  font-size: 10px;
  font-weight: 700;
  border-radius: 10px;
  min-width: 16px;
  height: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 4px;
}
.sidebar-badge-dot {
  position: absolute;
  top: 5px;
  right: 5px;
  width: 6px;
  height: 6px;
  background: #ef4444;
  border-radius: 50%;
  border: 1.5px solid #111827;
}

/* ── Footer ───────────────────────────────────────────────────────────────── */
.sidebar-footer {
  flex-shrink: 0;
  padding: 6px 8px 8px;
  border-top: 1px solid rgba(255,255,255,0.05);
}

.sidebar-logout {
  display: flex;
  align-items: center;
  gap: 9px;
  width: 100%;
  padding: 8px 10px;
  background: none;
  border: none;
  border-radius: 7px;
  cursor: pointer;
  color: #475569;
  transition: background 0.15s, color 0.15s;
  font-size: 13px;
}
.sidebar-logout:hover {
  background: rgba(239,68,68,0.08);
  color: #f87171;
}
.sidebar-logout .sidebar-item-icon { color: inherit; }
</style>
