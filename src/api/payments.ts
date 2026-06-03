import api from './axios'
import type { ApiResponse, PageResponse, PaymentResponse, PaymentAttemptResponse, PaymentEventResponse, PaymentFeeResponse, RefundResponse } from '@/types'

export const paymentApi = {
  list:        (params?: object) => api.get<ApiResponse<PageResponse<PaymentResponse>>>('/payments', { params }),
  getById:     (id: string)      => api.get<ApiResponse<PaymentResponse>>(`/payments/${id}`),
  getAttempts: (id: string)      => api.get<ApiResponse<PaymentAttemptResponse[]>>(`/payments/${id}/attempts`),
  getEvents:   (id: string)      => api.get<ApiResponse<PaymentEventResponse[]>>(`/payments/${id}/events`),
  getFees:     (id: string)      => api.get<ApiResponse<PageResponse<PaymentFeeResponse>>>(`/payment-fees`, { params: { referenceId: id } }),
  getRefunds:  (id: string)      => api.get<ApiResponse<RefundResponse[]>>(`/payments/${id}/refunds`),
  anonymize:   (id: string)      => api.post(`/privacy/payments/${id}/anonymize`)
}
