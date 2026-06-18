import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import type { Permission } from '@/types'

declare module 'vue-router' {
  interface RouteMeta {
    requiresAuth?: boolean
    permission?:   Permission
  }
}

const router = createRouter({
  history: createWebHistory(),
  routes: [
    // ── Auth ────────────────────────────────────────────────────────────────
    {
      path: '/login',
      component: () => import('@/layouts/AuthLayout.vue'),
      children: [
        { path: '', name: 'login', component: () => import('@/views/auth/LoginView.vue') }
      ]
    },
    {
      path: '/2fa',
      component: () => import('@/layouts/AuthLayout.vue'),
      children: [
        { path: '', name: '2fa', component: () => import('@/views/auth/TwoFaView.vue') }
      ]
    },
    {
      path: '/2fa/setup',
      component: () => import('@/layouts/AuthLayout.vue'),
      children: [
        { path: '', name: '2fa-setup', component: () => import('@/views/auth/TwoFaSetupView.vue') }
      ]
    },

    // ── Dashboard ────────────────────────────────────────────────────────────
    {
      path: '/',
      component: () => import('@/layouts/DashboardLayout.vue'),
      meta: { requiresAuth: true },
      children: [
        { path: '', redirect: '/dashboard' },

        // ── Overview ─────────────────────────────────────────────────────
        { path: 'dashboard', name: 'dashboard',
          component: () => import('@/views/dashboard/DashboardView.vue') },

        // ── Configuration (epic §3-§9) ────────────────────────────────────
        { path: 'business-entities', name: 'business-entities',
          component: () => import('@/views/business-entities/BusinessEntitiesView.vue'),
          meta: { requiresAuth: true, permission: 'MERCHANT_VIEW' } },

        { path: 'merchants/:id', name: 'merchant-detail',
          component: () => import('@/views/business-entities/MerchantDetailView.vue'),
          meta: { requiresAuth: true, permission: 'MERCHANT_VIEW' } },

        { path: 'providers/:id', name: 'provider-detail',
          component: () => import('@/views/business-entities/ProviderDetailView.vue'),
          meta: { requiresAuth: true, permission: 'PROVIDER_VIEW' } },

        { path: 'terminals', name: 'terminals',
          component: () => import('@/views/terminals/TerminalsView.vue'),
          meta: { requiresAuth: true, permission: 'PROVIDER_VIEW' } },

        { path: 'terminals/:id', name: 'terminal-detail',
          component: () => import('@/views/terminals/TerminalDetailView.vue'),
          meta: { requiresAuth: true, permission: 'PROVIDER_VIEW' } },

        { path: 'shops', name: 'shops',
          component: () => import('@/views/shops/ShopsView.vue'),
          meta: { requiresAuth: true, permission: 'MERCHANT_VIEW' } },

        { path: 'shops/:id', name: 'shop-detail',
          component: () => import('@/views/shops/ShopDetailView.vue'),
          meta: { requiresAuth: true, permission: 'MERCHANT_VIEW' } },

        { path: 'shops/:id/checkout-preview', name: 'checkout-preview',
          component: () => import('@/views/shops/CheckoutPreviewView.vue'),
          meta: { requiresAuth: true, permission: 'MERCHANT_VIEW' } },

        { path: 'connectors/:id', name: 'connector-detail',
          component: () => import('@/views/connectors/ConnectorDetailView.vue'),
          meta: { requiresAuth: true, permission: 'MERCHANT_VIEW' } },

        // ── System ────────────────────────────────────────────────────────
        { path: 'api-keys', name: 'api-keys',
          component: () => import('@/views/apikeys/ApiKeysView.vue'),
          meta: { requiresAuth: true, permission: 'MERCHANT_VIEW' } },

        { path: 'settings', name: 'settings',
          component: () => import('@/views/settings/SettingsView.vue'),
          meta: { requiresAuth: true } },

        { path: 'audit-logs', name: 'audit-logs',
          component: () => import('@/views/audit-logs/AuditLogsView.vue'),
          meta: { requiresAuth: true, permission: 'AUDIT_VIEW' } },

        { path: 'admin-users', name: 'admin-users',
          component: () => import('@/views/admin-users/AdminUsersView.vue'),
          meta: { requiresAuth: true, permission: 'ADMIN_USER_MANAGE' } },
      ]
    },

    { path: '/:pathMatch(.*)*', redirect: '/dashboard' }
  ]
})

router.beforeEach(async to => {
  const auth = useAuthStore()

  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return { name: 'login' }
  }

  if (auth.isAuthenticated && !auth.userRole) {
    await auth.fetchMe()
  }

  // Force 2FA setup for authenticated users who haven't set it up yet
  if (auth.isAuthenticated && !auth.totpEnabled && to.name !== '2fa-setup') {
    return { name: '2fa-setup' }
  }

  // Block already-enrolled users from revisiting the setup page
  if (auth.isAuthenticated && auth.totpEnabled && to.name === '2fa-setup') {
    return { name: 'dashboard' }
  }

  if ((to.name === 'login' || to.name === '2fa') && auth.isAuthenticated) {
    return { name: 'dashboard' }
  }

  if (to.meta.permission && !auth.can(to.meta.permission)) {
    return { name: 'dashboard' }
  }
})

export default router
