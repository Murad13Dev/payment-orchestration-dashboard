import api from './axios'
import type { ApiResponse, PageResponse, BackupStatusResponse, BackupRecordResponse, BackupType, BackupStatus } from '@/types'

export const backupApi = {
  status:  () =>
    api.get<ApiResponse<BackupStatusResponse>>('/backup/status'),

  history: (params?: object) =>
    api.get<ApiResponse<PageResponse<BackupRecordResponse>>>('/backup/history', { params }),

  record:  (data: {
    backupType: BackupType; status: BackupStatus
    sizeBytes?: number; storageLocation?: string
    checksum?: string; notes?: string
    startedAt: string; completedAt?: string
  }) => api.post<ApiResponse<BackupRecordResponse>>('/backup/record', data)
}
