import api from './axios'
import type { ApiResponse, PageResponse, SettlementResponse } from '@/types'

export const settlementApi = {
  list:     (params?: object) => api.get<ApiResponse<PageResponse<SettlementResponse>>>('/settlements', { params }),
  getById:  (id: string)      => api.get<ApiResponse<SettlementResponse>>(`/settlements/${id}`),
  generate: (data: object)    => api.post<ApiResponse<SettlementResponse>>('/settlements/generate', data),
  confirm:  (id: string)      => api.patch<ApiResponse<SettlementResponse>>(`/settlements/${id}/confirm`),
  markPaid: (id: string)      => api.patch<ApiResponse<SettlementResponse>>(`/settlements/${id}/mark-paid`),
  cancel:   (id: string)      => api.patch<ApiResponse<SettlementResponse>>(`/settlements/${id}/cancel`),
  exportCsv:(id: string)      => api.get(`/settlements/${id}/export`, { responseType: 'blob' })
}
