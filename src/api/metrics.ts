import api from './axios'
import type { ApiResponse, DashboardMetrics } from '@/types'

export const metricsApi = {
  dashboard: () => api.get<ApiResponse<DashboardMetrics>>('/metrics/dashboard')
}
