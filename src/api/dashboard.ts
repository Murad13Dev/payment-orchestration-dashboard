import api from './axios'
import type { ApiResponse } from '@/types'

export interface DashboardCounters {
  merchants:  number
  providers:  number
  terminals:  number
  shops:      number
  connectors: number
}

export interface DashboardMerchantRow {
  id:               string
  name:             string
  country:          string | null
  status:           string
  onboardingStatus: string | null
  shopCount:        number
  createdAt:        string
}

export interface DashboardTerminalRow {
  id:           string
  name:         string
  providerName: string
  providerBrand: string
  status:       string
}

export interface DashboardActivityRow {
  id:          number
  action:      string
  entityType:  string
  actorEmail:  string
  description: string | null
  createdAt:   string
}

export interface DashboardChartPoint {
  date:  string
  count: number
}

export interface DashboardStats {
  counters:       DashboardCounters
  topMerchants:   DashboardMerchantRow[]
  terminalHealth: DashboardTerminalRow[]
  recentActivity: DashboardActivityRow[]
  activityChart:  DashboardChartPoint[]
}

export const dashboardApi = {
  getStats: () => api.get<ApiResponse<DashboardStats>>('/dashboard/stats'),
}
