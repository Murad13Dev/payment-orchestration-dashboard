import api from './axios'
import type { ApiResponse, PageResponse, ConnectorResponse, CreateConnectorRequest } from '@/types'

export const connectorApi = {
  list:   (params?: object) => api.get<ApiResponse<PageResponse<ConnectorResponse>>>('/connectors', { params }),
  getById:(id: string)      => api.get<ApiResponse<ConnectorResponse>>(`/connectors/${id}`),
  create: (data: CreateConnectorRequest) => api.post<ApiResponse<ConnectorResponse>>('/connectors', data),
  updateStatus:  (id: string, status: string) => api.patch<ApiResponse<ConnectorResponse>>(`/connectors/${id}/status`, { status }),
  updateFilters: (id: string, filters: { filterType: string; filterValue: string }[]) =>
    api.put<ApiResponse<ConnectorResponse>>(`/connectors/${id}/filters`, { filters })
}
