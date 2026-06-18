import api from './axios'
import type { ApiResponse } from '@/types'

export interface DashboardCounters {
  merchants:         number
  providers:         number
  terminals:         number
  disabledTerminals: number
  shops:             number
  activeShops:       number
  inactiveShops:     number
  connectors:        number
  checkoutOptions:   number
  apiKeys:           number
}

export interface DashboardWarning {
  type:     string
  severity: 'HIGH' | 'MEDIUM' | 'LOW'
  message:  string
  count:    number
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
  id:            string
  name:          string
  providerName:  string
  providerBrand: string
  status:        string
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
  warnings:       DashboardWarning[]
  topMerchants:   DashboardMerchantRow[]
  terminalHealth: DashboardTerminalRow[]
  recentActivity: DashboardActivityRow[]
  activityChart:  DashboardChartPoint[]
}

/** Persisted layout document. `layout` is null when the user has no saved layout. */
export interface DashboardLayoutEnvelope {
  layout: PersistedLayout | null
}

export interface PersistedWidget {
  i:         string
  widgetKey: string
  x:         number
  y:         number
  w:         number
  h:         number
  visible:   boolean
  collapsed: boolean
  prevH?:    number   // height to restore when un-collapsing
  settings:  Record<string, string | boolean>
}

export interface PersistedLayout {
  version:  number
  template: string
  widgets:  PersistedWidget[]
}

export const dashboardApi = {
  getStats:   () => api.get<ApiResponse<DashboardStats>>('/dashboard/stats'),
  getSummary: () => api.get<ApiResponse<DashboardStats>>('/dashboard/summary'),

  getLayout:  () => api.get<ApiResponse<DashboardLayoutEnvelope>>('/dashboard/layout'),
  saveLayout: (layout: PersistedLayout) =>
    api.put<ApiResponse<DashboardLayoutEnvelope>>('/dashboard/layout', { layout }),
  resetLayout: () =>
    api.post<ApiResponse<DashboardLayoutEnvelope>>('/dashboard/layout/reset'),
}
