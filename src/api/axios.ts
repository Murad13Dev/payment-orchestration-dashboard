import axios from 'axios'
import type { AxiosInstance } from 'axios'

const api: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 30_000,
  headers: { 'Content-Type': 'application/json' }
})

// ── Request: attach access token ──────────────────────────────────────────────
api.interceptors.request.use(config => {
  const token = localStorage.getItem('accessToken')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// ── Response: transparent token refresh ───────────────────────────────────────
type PendingRequest = { resolve: (token: string) => void; reject: (err: unknown) => void }

let isRefreshing = false
let pendingQueue: PendingRequest[] = []

function drainQueue(err: unknown, token?: string) {
  pendingQueue.forEach(({ resolve, reject }) => (err ? reject(err) : resolve(token!)))
  pendingQueue = []
}

api.interceptors.response.use(
  response => response,
  async error => {
    const original = error.config

    // Auth endpoints (login, 2fa, refresh) must NOT trigger token refresh —
    // a 401 there means wrong credentials, not an expired session.
    const isAuthEndpoint = original.url?.includes('/auth/')
    if (error.response?.status !== 401 || original._retry || isAuthEndpoint) {
      return Promise.reject(error)
    }

    if (isRefreshing) {
      return new Promise<string>((resolve, reject) => {
        pendingQueue.push({ resolve, reject })
      }).then(token => {
        original.headers.Authorization = `Bearer ${token}`
        return api(original)
      })
    }

    original._retry = true
    isRefreshing = true

    try {
      const refreshToken = localStorage.getItem('refreshToken')
      if (!refreshToken) throw new Error('No refresh token')

      const { data } = await axios.post(
        `${api.defaults.baseURL}/auth/refresh`,
        { refreshToken }
      )

      const newAccess  = data.data.accessToken  as string
      const newRefresh = data.data.refreshToken as string

      localStorage.setItem('accessToken',  newAccess)
      localStorage.setItem('refreshToken', newRefresh)

      api.defaults.headers.common.Authorization = `Bearer ${newAccess}`
      drainQueue(null, newAccess)

      original.headers.Authorization = `Bearer ${newAccess}`
      return api(original)
    } catch (refreshError) {
      drainQueue(refreshError)
      localStorage.removeItem('accessToken')
      localStorage.removeItem('refreshToken')
      window.location.href = '/login'
      return Promise.reject(refreshError)
    } finally {
      isRefreshing = false
    }
  }
)

export default api
