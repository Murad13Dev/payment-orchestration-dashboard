import api from './axios'
import type { ApiResponse, PageResponse, DisputeResponse, DisputeStatus } from '@/types'

export const disputeApi = {
  list:     (params?: object)    => api.get<ApiResponse<PageResponse<DisputeResponse>>>('/disputes', { params }),
  getById:  (id: string)         => api.get<ApiResponse<DisputeResponse>>(`/disputes/${id}`),
  create:   (data: object)       => api.post<ApiResponse<DisputeResponse>>('/disputes', data),
  updateStatus: (id: string, status: DisputeStatus, notes?: string) =>
    api.patch<ApiResponse<DisputeResponse>>(`/disputes/${id}/status`, { status, notes }),
  uploadEvidence: (id: string, formData: FormData) =>
    api.post(`/disputes/${id}/evidence`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  listEvidence: (id: string)     => api.get(`/disputes/${id}/evidence`),
  getHistory:   (id: string)     => api.get(`/disputes/${id}/history`)
}
