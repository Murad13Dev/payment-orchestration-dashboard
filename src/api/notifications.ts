import api from './axios'
import type { ApiResponse, PageResponse, NotificationResponse } from '@/types'

export const notificationApi = {
  list:        (params?: object) => api.get<ApiResponse<PageResponse<NotificationResponse>>>('/notifications', { params }),
  unreadCount: ()                => api.get<ApiResponse<number>>('/notifications/unread-count'),
  markRead:    (id: string)      => api.patch(`/notifications/${id}/read`),
  markAllRead: ()                => api.patch('/notifications/read-all')
}
