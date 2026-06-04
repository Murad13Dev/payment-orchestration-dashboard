import api from './axios'
import type { ApiResponse, PageResponse, ConsistencyReportResponse } from '@/types'

export const consistencyApi = {
  listReports: (params?: object) =>
    api.get<ApiResponse<PageResponse<ConsistencyReportResponse>>>('/consistency/reports', { params }),

  latest: () =>
    api.get<ApiResponse<ConsistencyReportResponse>>('/consistency/reports/latest'),

  getById: (id: string) =>
    api.get<ApiResponse<ConsistencyReportResponse>>(`/consistency/reports/${id}`),

  run: () =>
    api.post<ApiResponse<ConsistencyReportResponse>>('/consistency/run')
}
