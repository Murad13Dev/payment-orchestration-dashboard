import api from './axios'
import type { ApiResponse, AdminMeResponse } from '@/types'

export const meApi = {
  me: () => api.get<ApiResponse<AdminMeResponse>>('/me')
}
