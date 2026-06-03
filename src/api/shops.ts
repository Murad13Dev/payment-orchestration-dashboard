import api from './axios'
import type {
  ApiResponse, PageResponse,
  ShopResponse, CreateShopRequest, UpdateShopRequest,
  ProcessingSettingsResponse, CheckoutSettingsResponse
} from '@/types'

export const shopApi = {
  list:    (params?: object) => api.get<ApiResponse<PageResponse<ShopResponse>>>('/shops', { params }),
  getById: (id: string)      => api.get<ApiResponse<ShopResponse>>(`/shops/${id}`),
  create:  (data: CreateShopRequest)  => api.post<ApiResponse<ShopResponse>>('/shops', data),
  update:  (id: string, data: UpdateShopRequest) => api.patch<ApiResponse<ShopResponse>>(`/shops/${id}`, data),
  updateStatus:         (id: string, status: string) => api.patch<ApiResponse<ShopResponse>>(`/shops/${id}/status`, { status }),
  regenerateSigningKey: (id: string) => api.post<ApiResponse<ShopResponse>>(`/shops/${id}/signing-key/regenerate`),

  getProcessingSettings:    (id: string) => api.get<ApiResponse<ProcessingSettingsResponse>>(`/shops/${id}/processing-settings`),
  updateProcessingSettings: (id: string, data: object) => api.patch<ApiResponse<ProcessingSettingsResponse>>(`/shops/${id}/processing-settings`, data),
  getCheckoutSettings:      (id: string) => api.get<ApiResponse<CheckoutSettingsResponse>>(`/shops/${id}/checkout-settings`),
  updateCheckoutSettings:   (id: string, data: object) => api.patch<ApiResponse<CheckoutSettingsResponse>>(`/shops/${id}/checkout-settings`, data)
}
