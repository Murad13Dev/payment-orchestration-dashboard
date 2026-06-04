import axios from 'axios'
import type { AxiosInstance } from 'axios'

const api: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api/admin',
  timeout: 30_000,
  headers: { 'Content-Type': 'application/json' }
})

// Attach access token to every request
api.interceptors.request.use(config => {
  const token = localStorage.getItem('accessToken')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Response interceptor — handle auth errors globally
api.interceptors.response.use(
  response => response,
  error => {
    const status         = error.response?.status
    const isAuthEndpoint = error.config?.url?.includes('/auth/')

    if (status === 401 && !isAuthEndpoint) {
      // Token expired — clear and redirect to login
      localStorage.removeItem('accessToken')
      window.location.href = '/login'
    }

    if (status === 403) {
      // Authenticated but no permission — fire event for App.vue to show toast
      window.dispatchEvent(new CustomEvent('api-access-denied', {
        detail: { message: error.response?.data?.message ?? 'You do not have permission to perform this action.' }
      }))
    }

    return Promise.reject(error)
  }
)

export default api
