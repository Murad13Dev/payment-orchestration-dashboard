import api from './axios'
import type { ApiResponse, PageResponse, AuditLogResponse } from '@/types'

export const auditLogApi = {
  list: (params?: object) => api.get<ApiResponse<PageResponse<AuditLogResponse>>>('/audit-logs', { params })
}
