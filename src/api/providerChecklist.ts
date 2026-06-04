import api from './axios'
import type { ApiResponse, ChecklistSummaryResponse, ChecklistItemResponse, ChecklistItemStatus } from '@/types'

export const providerChecklistApi = {
  summary: (providerId: string) =>
    api.get<ApiResponse<ChecklistSummaryResponse>>(`/providers/${providerId}/checklist`),

  updateItem: (providerId: string, item: string, status: ChecklistItemStatus, notes?: string) =>
    api.patch<ApiResponse<ChecklistItemResponse>>(
      `/providers/${providerId}/checklist/${item}`,
      { status, notes }
    ),

  goLive: (providerId: string) =>
    api.post<ApiResponse<unknown>>(`/providers/${providerId}/checklist/go-live`)
}
