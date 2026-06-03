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
        { path: '', redirect: '/merchants' },
        { path: 'merchants',  name: 'merchants',  component: () => import('@/views/merchants/MerchantsView.vue') },
        { path: 'providers',  name: 'providers',  component: () => import('@/views/providers/ProvidersView.vue') },
        { path: 'terminals',  name: 'terminals',  component: () => import('@/views/terminals/TerminalsView.vue') },
        { path: 'shops',      name: 'shops',      component: () => import('@/views/shops/ShopsView.vue') },
        { path: 'shops/:id',  name: 'shop-detail',component: () => import('@/views/shops/ShopDetailView.vue') },
        { path: 'audit-logs', name: 'audit-logs', component: () => import('@/views/audit-logs/AuditLogsView.vue') }
      ]
    },

    { path: '/:pathMatch(.*)*', redirect: '/merchants' }
  ]
})

router.beforeEach(to => {
  const auth = useAuthStore()
  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return { name: 'login' }
  }
  if ((to.name === 'login' || to.name === '2fa') && auth.isAuthenticated) {
    return { name: 'merchants' }
  }
})

export default router
