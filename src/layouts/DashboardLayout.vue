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
        // Mobile: fixed overlay drawer
        'max-lg:fixed max-lg:inset-y-0 max-lg:left-0',
        // Mobile open/closed
        isMobile ? (sidebarOpen ? 'max-lg:w-64 max-lg:translate-x-0' : 'max-lg:w-64 max-lg:-translate-x-full') : '',
        // Desktop: push layout, collapsible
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

      <!-- Nav -->
      <nav class="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
        <template v-for="section in navSections" :key="section.label">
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
            <span v-if="item.badge && unreadNotifications > 0 && sidebarOpen"
                  class="bg-red-500 text-white text-xs rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1 font-bold">
              {{ unreadNotifications > 9 ? '9+' : unreadNotifications }}
            </span>
            <span v-if="item.badge && unreadNotifications > 0 && !sidebarOpen"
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
          <!-- Sidebar toggle -->
          <button
            class="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors"
            @click="sidebarOpen = !sidebarOpen"
          >
            <i :class="['pi text-base', sidebarOpen ? 'pi-align-left' : 'pi-align-right']" />
          </button>

          <!-- Breadcrumb — hide on very small screens -->
          <div class="hidden sm:flex items-center gap-2 text-sm">
            <span class="text-slate-400 font-medium">Admin</span>
            <i class="pi pi-angle-right text-slate-300 text-xs" />
            <span class="text-slate-700 font-semibold truncate max-w-[200px]">{{ pageTitle }}</span>
          </div>
          <!-- Mobile: just page title -->
          <span class="sm:hidden text-slate-700 font-semibold text-sm truncate max-w-[180px]">{{ pageTitle }}</span>
        </div>

        <div class="flex items-center gap-1.5">
          <!-- Notification bell -->
          <RouterLink
            to="/notifications"
            class="relative w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors"
          >
            <i class="pi pi-bell text-sm" />
            <span v-if="unreadNotifications > 0"
                  class="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white" />
          </RouterLink>

          <!-- Avatar -->
          <div class="flex items-center gap-2 pl-2 ml-1 border-l border-slate-200">
            <div class="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-xs font-bold shadow-sm">
              A
            </div>
            <div class="hidden md:block">
              <p class="text-xs font-semibold text-slate-700 leading-tight">Admin</p>
              <p class="text-xs text-slate-400 leading-tight">Super Admin</p>
            </div>
          </div>
        </div>
      </header>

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
import { useAuthStore } from '@/stores/auth'
import { notificationApi } from '@/api/notifications'

const route  = useRoute()
const router = useRouter()
const auth   = useAuthStore()

// ── Responsive sidebar ──────────────────────────────────────────────────────

const isMobile   = ref(false)
const sidebarOpen = ref(true)

function checkMobile() {
  isMobile.value = window.innerWidth < 1024
  if (isMobile.value) {
    sidebarOpen.value = false   // closed by default on mobile
  } else {
    sidebarOpen.value = true    // open by default on desktop
  }
}

onMounted(() => {
  checkMobile()
  window.addEventListener('resize', checkMobile)
  loadNotifications()
})

onUnmounted(() => {
  window.removeEventListener('resize', checkMobile)
})

// Close sidebar on route change (mobile)
watch(() => route.path, () => {
  if (isMobile.value) sidebarOpen.value = false
})

// ── Notifications ────────────────────────────────────────────────────────────

const unreadNotifications = ref(0)

async function loadNotifications() {
  try {
    const res = await notificationApi.unreadCount()
    unreadNotifications.value = res.data.data
  } catch { /* ignore */ }
}

// ── Navigation ───────────────────────────────────────────────────────────────

const navSections = [
  {
    label: 'Overview',
    items: [
      { to: '/dashboard',     icon: 'pi-home',         label: 'Dashboard',      badge: false },
      { to: '/notifications', icon: 'pi-bell',         label: 'Notifications',  badge: true  }
    ]
  },
  {
    label: 'Configuration',
    items: [
      { to: '/business-entities', icon: 'pi-building',     label: 'Entities',   badge: false },
      { to: '/terminals',         icon: 'pi-tablet',        label: 'Terminals',  badge: false },
      { to: '/shops',             icon: 'pi-shopping-bag',  label: 'Shops',      badge: false },
      { to: '/audit-logs',        icon: 'pi-history',       label: 'Audit Logs', badge: false }
    ]
  },
  {
    label: 'Payments',
    items: [
      { to: '/payments',    icon: 'pi-credit-card', label: 'Payments',    badge: false },
      { to: '/settlements', icon: 'pi-money-bill',  label: 'Settlements', badge: false },
      { to: '/disputes',    icon: 'pi-shield',      label: 'Disputes',    badge: false }
    ]
  },
  {
    label: 'Operations',
    items: [
      { to: '/reconciliation', icon: 'pi-file-excel', label: 'Reconciliation', badge: false },
      { to: '/reports',        icon: 'pi-chart-bar',  label: 'Reports',        badge: false },
      { to: '/risk',           icon: 'pi-lock',       label: 'Risk',           badge: false }
    ]
  }
]

const routeLabels: Record<string, string> = {
  dashboard: 'Dashboard', 'business-entities': 'Business Entities',
  terminals: 'Terminals', shops: 'Shops', 'shop-detail': 'Shop Detail',
  'audit-logs': 'Audit Logs', payments: 'Payments', 'payment-detail': 'Payment Detail',
  settlements: 'Settlements', reconciliation: 'Reconciliation',
  reports: 'Reports', risk: 'Risk Management', disputes: 'Disputes',
  notifications: 'Notifications'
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
