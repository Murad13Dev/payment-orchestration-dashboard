import api from './axios'
import type { ApiResponse, PageResponse, IncidentResponse, CreateIncidentRequest, RunbookEntry } from '@/types'

export const incidentsApi = {
  list: (params?: object) =>
    api.get<ApiResponse<PageResponse<IncidentResponse>>>('/incidents', { params }),

  getById: (id: string) =>
    api.get<ApiResponse<IncidentResponse>>(`/incidents/${id}`),

  create: (data: CreateIncidentRequest) =>
    api.post<ApiResponse<IncidentResponse>>('/incidents', data),

  acknowledge: (id: string) =>
    api.patch<ApiResponse<IncidentResponse>>(`/incidents/${id}/acknowledge`),

  resolve: (id: string, resolutionNotes: string) =>
    api.patch<ApiResponse<IncidentResponse>>(`/incidents/${id}/resolve`, { resolutionNotes }),

  runbooks: () =>
    api.get<ApiResponse<RunbookEntry[]>>('/incidents/runbooks'),

  runbook: (id: string) =>
    api.get<ApiResponse<RunbookEntry>>(`/incidents/runbooks/${id}`)
}
