import api from './axios'
import type { ApiResponse, PageResponse, PaymentResponse, PaymentAttemptResponse, PaymentEventResponse, PaymentFeeResponse, RefundResponse } from '@/types'

export const paymentApi = {
  // Admin endpoints (base: /api/admin)
  list:        (params?: object) => api.get<ApiResponse<PageResponse<PaymentResponse>>>('/payments', { params }),
  getById:     (id: string)      => api.get<ApiResponse<PaymentResponse>>(`/payments/${id}`),
  getAttempts: (id: string)      => api.get<ApiResponse<PaymentAttemptResponse[]>>(`/payments/${id}/attempts`),
  getEvents:   (id: string)      => api.get<ApiResponse<PaymentEventResponse[]>>(`/payments/${id}/events`),
  getFees:     (id: string)      => api.get<ApiResponse<PaymentFeeResponse[]>>(`/payments/${id}/fees`),
  getRefunds:  (id: string)      => api.get<ApiResponse<RefundResponse[]>>(`/payments/${id}/refunds`),
  anonymize:   (id: string)      => api.post(`/privacy/payments/${id}/anonymize`)
}
