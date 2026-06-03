<template>
  <div class="flex h-screen overflow-hidden bg-slate-100">
    <!-- Sidebar -->
    <aside class="w-64 flex-shrink-0 bg-slate-900 flex flex-col">
      <!-- Logo -->
      <div class="px-6 py-5 border-b border-slate-700">
        <div class="flex items-center gap-3">
          <div class="w-8 h-8 rounded-lg bg-blue-500 flex items-center justify-center">
            <i class="pi pi-credit-card text-white text-sm" />
          </div>
          <span class="font-semibold text-white text-sm">Payment Orchestration</span>
        </div>
      </div>

      <!-- Navigation -->
      <nav class="flex-1 px-3 py-4 overflow-y-auto">
        <!-- Group labels -->
        <template v-for="section in navSections" :key="section.label">
          <p class="text-slate-500 text-xs font-semibold uppercase tracking-wider px-3 mb-1 mt-4 first:mt-0">
            {{ section.label }}
          </p>
          <RouterLink
            v-for="item in section.items"
            :key="item.to"
            :to="item.to"
            class="flex items-center gap-3 px-3 py-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors text-sm font-medium mb-0.5"
            active-class="!bg-blue-600 !text-white"
          >
            <i :class="['pi', item.icon, 'text-sm w-5']" />
            <span class="flex-1">{{ item.label }}</span>
            <span v-if="item.badge && unreadNotifications > 0"
                  class="bg-red-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center leading-none">
              {{ unreadNotifications > 9 ? '9+' : unreadNotifications }}
            </span>
          </RouterLink>
        </template>
      </nav>

      <!-- User + Logout -->
      <div class="px-3 py-4 border-t border-slate-700">
        <button
          class="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors text-sm font-medium"
          @click="handleLogout"
        >
          <i class="pi pi-sign-out text-base w-5" />
          Logout
        </button>
      </div>
    </aside>

    <!-- Main -->
    <div class="flex-1 flex flex-col min-w-0 overflow-hidden">
      <header class="bg-white border-b border-slate-200 px-6 py-3 flex items-center justify-between flex-shrink-0">
        <h2 class="text-slate-600 text-sm font-medium">{{ pageTitle }}</h2>
        <span class="text-xs text-slate-400">admin@payment.com</span>
      </header>
      <main class="flex-1 overflow-y-auto p-6">
        <RouterView />
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { notificationApi } from '@/api/notifications'

const route  = useRoute()
const router = useRouter()
const auth   = useAuthStore()

const unreadNotifications = ref(0)

onMounted(async () => {
  try {
    const res = await notificationApi.unreadCount()
    unreadNotifications.value = res.data.data
  } catch { /* ignore */ }
})

const navSections = [
  {
    label: 'Overview',
    items: [
      { to: '/dashboard',     icon: 'pi-home',         label: 'Dashboard'          },
      { to: '/notifications', icon: 'pi-bell',         label: 'Notifications', badge: true }
    ]
  },
  {
    label: 'Configuration',
    items: [
      { to: '/business-entities', icon: 'pi-briefcase',   label: 'Business Entities' },
      { to: '/terminals',         icon: 'pi-tablet',       label: 'Terminals'         },
      { to: '/shops',             icon: 'pi-shopping-bag', label: 'Shops'             },
      { to: '/audit-logs',        icon: 'pi-history',      label: 'Audit Logs'        }
    ]
  },
  {
    label: 'Payments',
    items: [
      { to: '/payments',      icon: 'pi-credit-card',  label: 'Payments'           },
      { to: '/settlements',   icon: 'pi-money-bill',   label: 'Settlements'        },
      { to: '/disputes',      icon: 'pi-shield',       label: 'Disputes'           }
    ]
  },
  {
    label: 'Operations',
    items: [
      { to: '/reconciliation', icon: 'pi-file-excel',  label: 'Reconciliation'     },
      { to: '/reports',        icon: 'pi-chart-bar',   label: 'Reports'            },
      { to: '/risk',           icon: 'pi-lock',        label: 'Risk Management'    }
    ]
  }
]

const pageTitle = computed(() => {
  const labels: Record<string, string> = {
    dashboard:            'Dashboard',
    'business-entities':  'Business Entities',
    terminals:            'PSP Terminals',
    shops:                'Shops',
    'shop-detail':        'Shop Detail',
    'audit-logs':         'Audit Logs',
    payments:             'Payments',
    'payment-detail':     'Payment Detail',
    settlements:          'Settlements',
    reconciliation:       'Reconciliation',
    reports:              'Reports',
    risk:                 'Risk Management',
    disputes:             'Disputes',
    notifications:        'Notifications'
  }
  return labels[route.name as string] ?? ''
})

async function handleLogout() {
  auth.logout()
  router.push('/login')
}
</script>
