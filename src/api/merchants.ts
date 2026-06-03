import api from './axios'
import type { ApiResponse, PageResponse, MerchantResponse, CreateMerchantRequest } from '@/types'

export const merchantApi = {
  list:   (params?: object) => api.get<ApiResponse<PageResponse<MerchantResponse>>>('/merchants', { params }),
  getById:(id: string)      => api.get<ApiResponse<MerchantResponse>>(`/merchants/${id}`),
  create: (data: CreateMerchantRequest) => api.post<ApiResponse<MerchantResponse>>('/merchants', data),
  updateStatus: (id: string, status: string) =>
    api.patch<ApiResponse<MerchantResponse>>(`/merchants/${id}/status`, { status })
}
