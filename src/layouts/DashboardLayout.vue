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
      <nav class="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <RouterLink
          v-for="item in navItems"
          :key="item.to"
          :to="item.to"
          class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors text-sm font-medium"
          active-class="!bg-blue-600 !text-white"
        >
          <i :class="['pi', item.icon, 'text-base w-5']" />
          {{ item.label }}
        </RouterLink>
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
      <!-- Top bar -->
      <header class="bg-white border-b border-slate-200 px-6 py-3 flex items-center justify-between flex-shrink-0">
        <h2 class="text-slate-600 text-sm font-medium">{{ pageTitle }}</h2>
        <span class="text-xs text-slate-400">admin@payment.com</span>
      </header>

      <!-- Content -->
      <main class="flex-1 overflow-y-auto p-6">
        <RouterView />
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const route  = useRoute()
const router = useRouter()
const auth   = useAuthStore()

const navItems = [
  { to: '/merchants',  icon: 'pi-building',    label: 'Merchants'   },
  { to: '/providers',  icon: 'pi-server',       label: 'Providers'   },
  { to: '/terminals',  icon: 'pi-tablet',       label: 'Terminals'   },
  { to: '/shops',      icon: 'pi-shopping-bag', label: 'Shops'       },
  { to: '/audit-logs', icon: 'pi-history',      label: 'Audit Logs'  }
]

const pageTitle = computed(() => {
  const labels: Record<string, string> = {
    merchants: 'Merchants',
    providers: 'Providers',
    terminals: 'PSP Terminals',
    shops: 'Shops',
    'shop-detail': 'Shop Detail',
    'audit-logs': 'Audit Logs'
  }
  return labels[route.name as string] ?? ''
})

async function handleLogout() {
  await auth.logout()
  router.push('/login')
}
</script>
