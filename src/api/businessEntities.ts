import api from './axios'
import type { ApiResponse, PageResponse, BusinessEntityResponse, CreateBusinessEntityRequest, UpdateBusinessEntityRequest } from '@/types'

export const businessEntityApi = {
  list:   (params?: object) =>
    api.get<ApiResponse<PageResponse<BusinessEntityResponse>>>('/business-entities', { params }),

  getById: (id: string) =>
    api.get<ApiResponse<BusinessEntityResponse>>(`/business-entities/${id}`),

  create: (data: CreateBusinessEntityRequest) =>
    api.post<ApiResponse<BusinessEntityResponse>>('/business-entities', data),

  update: (id: string, data: UpdateBusinessEntityRequest) =>
    api.patch<ApiResponse<BusinessEntityResponse>>(`/business-entities/${id}`, data),

  updateStatus: (id: string, status: string) =>
    api.patch<ApiResponse<BusinessEntityResponse>>(`/business-entities/${id}/status`, { status })
}
