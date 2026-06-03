import api from './axios'
import type { ApiResponse, PageResponse, ProviderResponse, CreateProviderRequest } from '@/types'

export const providerApi = {
  list:   (params?: object) => api.get<ApiResponse<PageResponse<ProviderResponse>>>('/providers', { params }),
  getById:(id: string)      => api.get<ApiResponse<ProviderResponse>>(`/providers/${id}`),
  create: (data: CreateProviderRequest) => api.post<ApiResponse<ProviderResponse>>('/providers', data),
  updateStatus: (id: string, status: string) =>
    api.patch<ApiResponse<ProviderResponse>>(`/providers/${id}/status`, { status })
}
