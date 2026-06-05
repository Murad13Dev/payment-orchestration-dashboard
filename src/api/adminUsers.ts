import api from './axios'
import type {
  ApiResponse, PageResponse,
  AdminUserResponse, CreateAdminUserRequest, AdminRole, Permission
} from '@/types'

export const adminUsersApi = {
  list:   (params?: object) =>
    api.get<ApiResponse<PageResponse<AdminUserResponse>>>('/users', { params }),

  getById: (id: string) =>
    api.get<ApiResponse<AdminUserResponse>>(`/users/${id}`),

  create: (data: CreateAdminUserRequest) =>
    api.post<ApiResponse<AdminUserResponse>>('/users', data),

  delete: (id: string) =>
    api.delete(`/users/${id}`),

  disable: (id: string) =>
    api.patch<ApiResponse<AdminUserResponse>>(`/users/${id}/disable`),

  enable: (id: string) =>
    api.patch<ApiResponse<AdminUserResponse>>(`/users/${id}/enable`),

  updateRole: (id: string, role: AdminRole) =>
    api.patch<ApiResponse<AdminUserResponse>>(`/users/${id}/role`, { role }),

  updatePermissions: (id: string, customPermissions: Permission[]) =>
    api.patch<ApiResponse<AdminUserResponse>>(`/users/${id}/permissions`, { customPermissions }),

  resetTwoFa: (id: string) =>
    api.post<ApiResponse<AdminUserResponse>>(`/users/${id}/reset-2fa`),

  resetPassword: (id: string, newPassword: string) =>
    api.post<ApiResponse<AdminUserResponse>>(`/users/${id}/reset-password`, { newPassword })
}
