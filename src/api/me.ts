import api from './axios'
import type { ApiResponse, AdminMeResponse } from '@/types'

export const meApi = {
  me: () =>
    api.get<ApiResponse<AdminMeResponse>>('/me'),

  setup2fa: () =>
    api.post<ApiResponse<{ secret: string; qrCode: string }>>('/me/2fa/setup'),

  enable2fa: (secret: string, code: string) =>
    api.post<ApiResponse<void>>('/me/2fa/enable', { secret, code }),

  disable2fa: (code: string) =>
    api.delete<ApiResponse<void>>('/me/2fa/disable', { data: { code } })
}
