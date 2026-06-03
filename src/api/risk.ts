import api from './axios'
import type { ApiResponse, BlockedEmail, BlockedCountry, VelocityLimit } from '@/types'

export const riskApi = {
  listBlockedEmails:    ()                                  => api.get<ApiResponse<BlockedEmail[]>>('/risk/blocked-emails'),
  blockEmail:           (data: { email: string; reason?: string; shopId?: string }) =>
    api.post<ApiResponse<BlockedEmail>>('/risk/blocked-emails', data),
  unblockEmail:         (id: string)                        => api.delete(`/risk/blocked-emails/${id}`),

  listBlockedCountries: ()                                  => api.get<ApiResponse<BlockedCountry[]>>('/risk/blocked-countries'),
  blockCountry:         (data: { countryCode: string; reason?: string }) =>
    api.post<ApiResponse<BlockedCountry>>('/risk/blocked-countries', data),
  unblockCountry:       (id: string)                        => api.delete(`/risk/blocked-countries/${id}`),

  listVelocityLimits:   ()                                  => api.get<ApiResponse<VelocityLimit[]>>('/risk/velocity-limits'),
  createVelocityLimit:  (data: object)                      => api.post<ApiResponse<VelocityLimit>>('/risk/velocity-limits', data),
  deleteVelocityLimit:  (id: string)                        => api.delete(`/risk/velocity-limits/${id}`)
}
