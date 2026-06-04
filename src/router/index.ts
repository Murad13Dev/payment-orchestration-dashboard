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

    // ── Dashboard ────────────────────────────────────────────────────────────
    {
      path: '/',
      component: () => import('@/layouts/DashboardLayout.vue'),
      meta: { requiresAuth: true },
      children: [
        { path: '', redirect: '/dashboard' },

        // ── Overview (all authenticated users) ──────────────────────────────
        { path: 'dashboard',     name: 'dashboard',     component: () => import('@/views/dashboard/DashboardView.vue') },
        { path: 'notifications', name: 'notifications', component: () => import('@/views/notifications/NotificationsView.vue'),
          meta: { requiresAuth: true, permission: 'PAYMENT_VIEW' } },

        // ── Configuration ─────────────────────────────────────────────────
        { path: 'business-entities', name: 'business-entities',
          component: () => import('@/views/business-entities/BusinessEntitiesView.vue'),
          meta: { requiresAuth: true, permission: 'MERCHANT_VIEW' } },
        { path: 'terminals',         name: 'terminals',
          component: () => import('@/views/terminals/TerminalsView.vue'),
          meta: { requiresAuth: true, permission: 'PROVIDER_VIEW' } },
        { path: 'shops',             name: 'shops',
          component: () => import('@/views/shops/ShopsView.vue'),
          meta: { requiresAuth: true, permission: 'MERCHANT_VIEW' } },
        { path: 'shops/:id',         name: 'shop-detail',
          component: () => import('@/views/shops/ShopDetailView.vue'),
          meta: { requiresAuth: true, permission: 'MERCHANT_VIEW' } },
        { path: 'audit-logs',        name: 'audit-logs',
          component: () => import('@/views/audit-logs/AuditLogsView.vue'),
          meta: { requiresAuth: true, permission: 'AUDIT_VIEW' } },

        // ── Payments ──────────────────────────────────────────────────────
        { path: 'payments',     name: 'payments',
          component: () => import('@/views/payments/PaymentsView.vue'),
          meta: { requiresAuth: true, permission: 'PAYMENT_VIEW' } },
        { path: 'payments/:id', name: 'payment-detail',
          component: () => import('@/views/payments/PaymentDetailView.vue'),
          meta: { requiresAuth: true, permission: 'PAYMENT_VIEW' } },
        { path: 'payments/:id/investigation', name: 'payment-investigation',
          component: () => import('@/views/payments/PaymentInvestigationView.vue'),
          meta: { requiresAuth: true, permission: 'PAYMENT_VIEW' } },
        { path: 'settlements',  name: 'settlements',
          component: () => import('@/views/settlements/SettlementsView.vue'),
          meta: { requiresAuth: true, permission: 'SETTLEMENT_VIEW' } },
        { path: 'disputes',     name: 'disputes',
          component: () => import('@/views/disputes/DisputesView.vue'),
          meta: { requiresAuth: true, permission: 'DISPUTE_VIEW' } },

        // ── Finance / Compliance ─────────────────────────────────────────
        { path: 'consistency', name: 'consistency',
          component: () => import('@/views/consistency/ConsistencyView.vue'),
          meta: { requiresAuth: true, permission: 'REPORT_VIEW' } },
        { path: 'release', name: 'release',
          component: () => import('@/views/release/ReleaseView.vue'),
          meta: { requiresAuth: true, permission: 'COMPLIANCE_VIEW' } },

        // ── Compliance / Operations ───────────────────────────────────────
        { path: 'incidents', name: 'incidents',
          component: () => import('@/views/incidents/IncidentsView.vue'),
          meta: { requiresAuth: true, permission: 'PAYMENT_VIEW' } },
        { path: 'backup', name: 'backup',
          component: () => import('@/views/backup/BackupView.vue'),
          meta: { requiresAuth: true, permission: 'COMPLIANCE_VIEW' } },

        // ── API Keys standalone page ──────────────────────────────────────
        { path: 'api-keys', name: 'api-keys',
          component: () => import('@/views/apikeys/ApiKeysView.vue'),
          meta: { requiresAuth: true, permission: 'MERCHANT_VIEW' } },

        // ── Detail pages ──────────────────────────────────────────────────
        { path: 'merchants/:id', name: 'merchant-detail',
          component: () => import('@/views/merchants/MerchantDetailView.vue'),
          meta: { requiresAuth: true, permission: 'MERCHANT_VIEW' } },
        { path: 'providers/:id', name: 'provider-detail',
          component: () => import('@/views/providers/ProviderDetailView.vue'),
          meta: { requiresAuth: true, permission: 'PROVIDER_VIEW' } },
        { path: 'terminals/:id', name: 'terminal-detail',
          component: () => import('@/views/terminals/TerminalDetailView.vue'),
          meta: { requiresAuth: true, permission: 'PROVIDER_VIEW' } },
        { path: 'connectors/:id', name: 'connector-detail',
          component: () => import('@/views/connectors/ConnectorDetailView.vue'),
          meta: { requiresAuth: true, permission: 'MERCHANT_VIEW' } },

        // ── Admin Users ──────────────────────────────────────────────────
        { path: 'admin-users', name: 'admin-users',
          component: () => import('@/views/admin-users/AdminUsersView.vue'),
          meta: { requiresAuth: true, permission: 'ADMIN_USER_MANAGE' } },

        // ── Operations ────────────────────────────────────────────────────
        { path: 'operations', name: 'operations',
          component: () => import('@/views/operations/OperationsView.vue'),
          meta: { requiresAuth: true, permission: 'PAYMENT_VIEW' } },

        { path: 'reconciliation', name: 'reconciliation',
          component: () => import('@/views/reconciliation/ReconciliationView.vue'),
          meta: { requiresAuth: true, permission: 'SETTLEMENT_VIEW' } },
        { path: 'reports',        name: 'reports',
          component: () => import('@/views/reports/ReportsView.vue'),
          meta: { requiresAuth: true, permission: 'REPORT_VIEW' } },
        { path: 'risk',           name: 'risk',
          component: () => import('@/views/risk/RiskView.vue'),
          meta: { requiresAuth: true, permission: 'RISK_RULE_VIEW' } },
      ]
    },

    { path: '/:pathMatch(.*)*', redirect: '/dashboard' }
  ]
})

router.beforeEach(async to => {
  const auth = useAuthStore()

  // Unauthenticated → login
  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return { name: 'login' }
  }

  // Authenticated but profile not yet loaded → fetch it
  if (auth.isAuthenticated && !auth.userRole) {
    await auth.fetchMe()
  }

  // Already authenticated → skip login/2fa pages
  if ((to.name === 'login' || to.name === '2fa') && auth.isAuthenticated) {
    return { name: 'dashboard' }
  }

  // Permission check
  if (to.meta.permission && !auth.can(to.meta.permission)) {
    return { name: 'dashboard' }
  }
})

export default router
