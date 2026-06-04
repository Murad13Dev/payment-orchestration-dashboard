import api from './axios'
import type { ApiResponse, MerchantResponse, MerchantOnboardingStatus } from '@/types'

export const merchantOnboardingApi = {
  updateOnboarding: (merchantId: string, data: {
    status?:               MerchantOnboardingStatus
    technicalContactName?:  string
    technicalContactEmail?: string
    technicalContactPhone?: string
  }) => api.patch<ApiResponse<MerchantResponse>>(`/merchants/${merchantId}/onboarding`, data),

  validateWebhook: (merchantId: string) =>
    api.post<ApiResponse<{ webhookUrl: string; reachable: boolean; httpStatus?: number; message: string }>>(
      `/merchants/${merchantId}/validate-webhook`
    ),

  setTestMode: (merchantId: string, shopId: string, enabled: boolean) =>
    api.post<ApiResponse<MerchantResponse>>(
      `/merchants/${merchantId}/shops/${shopId}/test-mode?enabled=${enabled}`
    ),

  goLive: (merchantId: string) =>
    api.post<ApiResponse<MerchantResponse>>(`/merchants/${merchantId}/go-live`)
}
