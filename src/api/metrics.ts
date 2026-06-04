import api from './axios'
import type { ApiResponse, DashboardMetrics, DailyPaymentStats } from '@/types'

export const metricsApi = {
  dashboard:   () => api.get<ApiResponse<DashboardMetrics>>('/metrics/dashboard'),
  dailyStats: (days = 7) =>
    api.get<ApiResponse<DailyPaymentStats[]>>('/metrics/daily-stats', { params: { days } })
}
