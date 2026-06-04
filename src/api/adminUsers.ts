import api from './axios'
import type {
  ApiResponse, PageResponse,
  AdminUserResponse, CreateAdminUserRequest, AdminRole
} from '@/types'

export const adminUsersApi = {
  list:   (params?: object) =>
    api.get<ApiResponse<PageResponse<AdminUserResponse>>>('/users', { params }),

  getById: (id: string) =>
    api.get<ApiResponse<AdminUserResponse>>(`/users/${id}`),

  create: (data: CreateAdminUserRequest) =>
    api.post<ApiResponse<AdminUserResponse>>('/users', data),

  disable: (id: string) =>
    api.patch<ApiResponse<AdminUserResponse>>(`/users/${id}/disable`),

  enable: (id: string) =>
    api.patch<ApiResponse<AdminUserResponse>>(`/users/${id}/enable`),

  updateRole: (id: string, role: AdminRole) =>
    api.patch<ApiResponse<AdminUserResponse>>(`/users/${id}/role`, { role }),

  resetTwoFa: (id: string) =>
    api.post<ApiResponse<AdminUserResponse>>(`/users/${id}/reset-2fa`),

  resetPassword: (id: string, newPassword: string) =>
    api.post<ApiResponse<AdminUserResponse>>(`/users/${id}/reset-password`, { newPassword })
}
