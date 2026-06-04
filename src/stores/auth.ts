import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { authApi } from '@/api/auth'
import { meApi }   from '@/api/me'
import type { LoginRequest, AdminRole, Permission } from '@/types'

export const useAuthStore = defineStore('auth', () => {

  const accessToken = ref<string | null>(localStorage.getItem('accessToken'))
  const tempToken   = ref<string | null>(null)

  // ── Profile (populated by fetchMe) ──────────────────────────────────────────
  const userId      = ref<string | null>(null)
  const userEmail   = ref<string | null>(null)
  const userRole    = ref<AdminRole | null>(null)
  const permissions = ref<Permission[]>([])
  const totpEnabled = ref<boolean>(false)

  const isAuthenticated = computed(() => !!accessToken.value)

  // ── Initials for avatar ──────────────────────────────────────────────────────
  const initials = computed(() => {
    if (!userEmail.value) return 'A'
    return userEmail.value.charAt(0).toUpperCase()
  })

  const roleLabel = computed<string>(() => {
    const labels: Record<AdminRole, string> = {
      SUPER_ADMIN:      'Super Admin',
      OPERATIONS_ADMIN: 'Operations',
      FINANCE_ADMIN:    'Finance',
      SUPPORT_ADMIN:    'Support',
      RISK_ADMIN:       'Risk',
      READ_ONLY_ADMIN:  'Read Only'
    }
    return userRole.value ? labels[userRole.value] : 'Admin'
  })

  // ── Auth actions ─────────────────────────────────────────────────────────────

  async function login(payload: LoginRequest) {
    const { data } = await authApi.login(payload)
    const res = data.data

    if (res.requiresTwoFa) {
      tempToken.value = res.tempToken!
      return { requiresTwoFa: true }
    }

    _setToken(res.accessToken!)
    await fetchMe()
    return { requiresTwoFa: false }
  }

  async function verifyTwoFa(otpCode: string) {
    const { data } = await authApi.verifyTwoFa({ tempToken: tempToken.value!, otpCode })
    _setToken(data.data.accessToken!)
    tempToken.value = null
    await fetchMe()
  }

  async function fetchMe() {
    if (!accessToken.value) return
    try {
      const { data } = await meApi.me()
      userId.value      = data.data.id
      userEmail.value   = data.data.email
      userRole.value    = data.data.role
      permissions.value = data.data.permissions
      totpEnabled.value = data.data.totpEnabled
    } catch {
      // Token invalid — force logout
      logout()
    }
  }

  function can(permission: Permission): boolean {
    return permissions.value.includes(permission)
  }

  function canAny(...perms: Permission[]): boolean {
    return perms.some(p => permissions.value.includes(p))
  }

  function logout() {
    _clearToken()
    userId.value      = null
    userEmail.value   = null
    userRole.value    = null
    permissions.value = []
    totpEnabled.value = false
  }

  function _setToken(token: string) {
    accessToken.value = token
    localStorage.setItem('accessToken', token)
  }

  function _clearToken() {
    accessToken.value = null
    localStorage.removeItem('accessToken')
  }

  return {
    accessToken, tempToken,
    userId, userEmail, userRole, permissions, totpEnabled,
    isAuthenticated, initials, roleLabel,
    login, verifyTwoFa, fetchMe, can, canAny, logout
  }
})
