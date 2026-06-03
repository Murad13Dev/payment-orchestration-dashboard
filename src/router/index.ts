import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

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
        { path: 'dashboard',          name: 'dashboard',          component: () => import('@/views/dashboard/DashboardView.vue') },
        { path: 'business-entities',  name: 'business-entities',  component: () => import('@/views/business-entities/BusinessEntitiesView.vue') },
        { path: 'terminals',          name: 'terminals',          component: () => import('@/views/terminals/TerminalsView.vue') },
        { path: 'shops',              name: 'shops',              component: () => import('@/views/shops/ShopsView.vue') },
        { path: 'shops/:id',          name: 'shop-detail',        component: () => import('@/views/shops/ShopDetailView.vue') },
        { path: 'audit-logs',         name: 'audit-logs',         component: () => import('@/views/audit-logs/AuditLogsView.vue') },
        // V2+ pages
        { path: 'payments',           name: 'payments',           component: () => import('@/views/payments/PaymentsView.vue') },
        { path: 'payments/:id',       name: 'payment-detail',     component: () => import('@/views/payments/PaymentDetailView.vue') },
        { path: 'settlements',        name: 'settlements',        component: () => import('@/views/settlements/SettlementsView.vue') },
        { path: 'reconciliation',     name: 'reconciliation',     component: () => import('@/views/reconciliation/ReconciliationView.vue') },
        { path: 'reports',            name: 'reports',            component: () => import('@/views/reports/ReportsView.vue') },
        { path: 'risk',               name: 'risk',               component: () => import('@/views/risk/RiskView.vue') },
        { path: 'disputes',           name: 'disputes',           component: () => import('@/views/disputes/DisputesView.vue') },
        { path: 'notifications',      name: 'notifications',      component: () => import('@/views/notifications/NotificationsView.vue') }
      ]
    },

    { path: '/:pathMatch(.*)*', redirect: '/business-entities' }
  ]
})

router.beforeEach(to => {
  const auth = useAuthStore()
  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return { name: 'login' }
  }
  if ((to.name === 'login' || to.name === '2fa') && auth.isAuthenticated) {
    return { name: 'business-entities' }
  }
})

export default router
