import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { authApi } from '@/api/auth'
import type { LoginRequest, VerifyTwoFaRequest } from '@/types'

export const useAuthStore = defineStore('auth', () => {
  const accessToken  = ref<string | null>(localStorage.getItem('accessToken'))
  const refreshToken = ref<string | null>(localStorage.getItem('refreshToken'))
  const tempToken    = ref<string | null>(null)

  const isAuthenticated = computed(() => !!accessToken.value)

  async function login(payload: LoginRequest) {
    const { data } = await authApi.login(payload)
    const res = data.data

    if (res.requiresTwoFa) {
      tempToken.value = res.tempToken!
      return { requiresTwoFa: true }
    }

    _setTokens(res.accessToken!, res.refreshToken!)
    return { requiresTwoFa: false }
  }

  async function verifyTwoFa(otpCode: string) {
    const payload: VerifyTwoFaRequest = { tempToken: tempToken.value!, otpCode }
    const { data } = await authApi.verifyTwoFa(payload)
    _setTokens(data.data.accessToken!, data.data.refreshToken!)
    tempToken.value = null
  }

  async function logout() {
    if (refreshToken.value) {
      await authApi.logout({ refreshToken: refreshToken.value }).catch(() => {})
    }
    _clearTokens()
  }

  function _setTokens(access: string, refresh: string) {
    accessToken.value  = access
    refreshToken.value = refresh
    localStorage.setItem('accessToken',  access)
    localStorage.setItem('refreshToken', refresh)
  }

  function _clearTokens() {
    accessToken.value  = null
    refreshToken.value = null
    localStorage.removeItem('accessToken')
    localStorage.removeItem('refreshToken')
  }

  return { accessToken, refreshToken, tempToken, isAuthenticated, login, verifyTwoFa, logout }
})
