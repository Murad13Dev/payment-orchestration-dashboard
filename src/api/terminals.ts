import api from './axios'
import type { ApiResponse, PageResponse, TerminalResponse, CreateTerminalRequest } from '@/types'

export const terminalApi = {
  list:   (params?: object) => api.get<ApiResponse<PageResponse<TerminalResponse>>>('/terminals', { params }),
  getById:(id: string)      => api.get<ApiResponse<TerminalResponse>>(`/terminals/${id}`),
  create: (data: CreateTerminalRequest) => api.post<ApiResponse<TerminalResponse>>('/terminals', data),
  updateStatus: (id: string, status: string) =>
    api.patch<ApiResponse<TerminalResponse>>(`/terminals/${id}/status`, { status })
}
