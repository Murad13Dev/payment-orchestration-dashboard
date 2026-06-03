import api from './axios'
import type { ApiResponse, PageResponse, ReconciliationImportResponse, ReconciliationItemResponse, ReviewStatus } from '@/types'

export const reconciliationApi = {
  list:    (params?: object) => api.get<ApiResponse<PageResponse<ReconciliationImportResponse>>>('/reconciliation', { params }),
  getById: (id: string)      => api.get<ApiResponse<ReconciliationImportResponse>>(`/reconciliation/${id}`),
  upload:  (formData: FormData) => api.post<ApiResponse<ReconciliationImportResponse>>('/reconciliation/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  listItems: (id: string, params?: object) =>
    api.get<ApiResponse<PageResponse<ReconciliationItemResponse>>>(`/reconciliation/${id}/items`, { params }),
  reviewItem: (itemId: string, reviewStatus: ReviewStatus, notes?: string) =>
    api.patch<ApiResponse<ReconciliationItemResponse>>(`/reconciliation/items/${itemId}/review`, null, {
      params: { reviewStatus, notes }
    })
}
