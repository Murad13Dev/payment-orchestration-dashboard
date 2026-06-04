import api from './axios'
import type { ApiResponse, PageResponse, FeatureFlagState } from '@/types'

export const releaseApi = {
  info: () =>
    api.get<ApiResponse<Record<string, unknown>>>('/release/info'),

  features: () =>
    api.get<ApiResponse<Record<string, FeatureFlagState>>>('/release/features'),

  toggleFlag: (flagName: string, enabled: boolean, description?: string) =>
    api.patch<ApiResponse<FeatureFlagState>>(`/release/features/${flagName}`, undefined, {
      params: { enabled, description }
    }),

  checklists: () =>
    api.get<ApiResponse<Array<{ id: string; title: string; description: string; items: string[] }>>>('/release/checklists'),

  checklist: (id: string) =>
    api.get<ApiResponse<{ id: string; title: string; description: string; items: string[] }>>(`/release/checklists/${id}`)
}
