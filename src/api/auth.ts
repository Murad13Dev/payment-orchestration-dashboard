import api from './axios'
import type { ApiResponse, AuthResponse, LoginRequest, VerifyTwoFaRequest, RefreshTokenRequest } from '@/types'

export const authApi = {
  login:      (data: LoginRequest)            => api.post<ApiResponse<AuthResponse>>('/auth/login', data),
  verifyTwoFa:(data: VerifyTwoFaRequest)      => api.post<ApiResponse<AuthResponse>>('/auth/2fa/verify', data),
  refresh:    (data: RefreshTokenRequest)     => api.post<ApiResponse<AuthResponse>>('/auth/refresh', data),
  logout:     (data: RefreshTokenRequest)     => api.post<ApiResponse<void>>('/auth/logout', data)
}
