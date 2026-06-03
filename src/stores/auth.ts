import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { authApi } from '@/api/auth'
import type { LoginRequest } from '@/types'

export const useAuthStore = defineStore('auth', () => {
  const accessToken = ref<string | null>(localStorage.getItem('accessToken'))
  const tempToken   = ref<string | null>(null)

  const isAuthenticated = computed(() => !!accessToken.value)

  async function login(payload: LoginRequest) {
    const { data } = await authApi.login(payload)
    const res = data.data

    if (res.requiresTwoFa) {
      tempToken.value = res.tempToken!
      return { requiresTwoFa: true }
    }

    _setToken(res.accessToken!)
    return { requiresTwoFa: false }
  }

  async function verifyTwoFa(otpCode: string) {
    const { data } = await authApi.verifyTwoFa({ tempToken: tempToken.value!, otpCode })
    _setToken(data.data.accessToken!)
    tempToken.value = null
  }

  function logout() {
    _clearToken()
  }

  function _setToken(token: string) {
    accessToken.value = token
    localStorage.setItem('accessToken', token)
  }

  function _clearToken() {
    accessToken.value = null
    localStorage.removeItem('accessToken')
  }

  return { accessToken, tempToken, isAuthenticated, login, verifyTwoFa, logout }
})
