import api from './axios'
import type { ApiResponse, PageResponse, ApiKeyResponse } from '@/types'

export const apiKeyApi = {
  list:   (params?: object) => api.get<ApiResponse<PageResponse<ApiKeyResponse>>>('/api-keys', { params }),
  getById:(id: string)      => api.get<ApiResponse<ApiKeyResponse>>(`/api-keys/${id}`),
  create: (data: { shopId: string; name: string }) => api.post<ApiResponse<ApiKeyResponse>>('/api-keys', data),
  updateStatus: (id: string, status: string) =>
    api.patch<ApiResponse<ApiKeyResponse>>(`/api-keys/${id}/status`, { status })
}
