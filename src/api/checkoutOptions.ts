import api from './axios'
import type { ApiResponse, PageResponse, CheckoutOptionResponse, CreateCheckoutOptionRequest } from '@/types'

export const checkoutOptionApi = {
  list:   (params?: object) => api.get<ApiResponse<PageResponse<CheckoutOptionResponse>>>('/checkout-options', { params }),
  getById:(id: string)      => api.get<ApiResponse<CheckoutOptionResponse>>(`/checkout-options/${id}`),
  create: (data: CreateCheckoutOptionRequest) => api.post<ApiResponse<CheckoutOptionResponse>>('/checkout-options', data),
  update: (id: string, data: object) => api.patch<ApiResponse<CheckoutOptionResponse>>(`/checkout-options/${id}`, data),
  updateStatus: (id: string, status: string) =>
    api.patch<ApiResponse<CheckoutOptionResponse>>(`/checkout-options/${id}/status`, { status }),
  updateAdditionalFields: (id: string, fields: object[]) =>
    api.put<ApiResponse<CheckoutOptionResponse>>(`/checkout-options/${id}/additional-fields`, { fields })
}
