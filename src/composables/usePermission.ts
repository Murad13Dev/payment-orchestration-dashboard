import { useAuthStore } from '@/stores/auth'
import type { Permission } from '@/types'

/**
 * Composable for permission checks in components and router guards.
 *
 * Usage:
 *   const { can, canAny } = usePermission()
 *   if (can('PAYMENT_VIEW')) { ... }
 *   v-if="can('MERCHANT_CREATE')"
 */
export function usePermission() {
  const auth = useAuthStore()

  const can    = (p: Permission)       => auth.can(p)
  const canAny = (...p: Permission[])  => auth.canAny(...p)

  return { can, canAny }
}
