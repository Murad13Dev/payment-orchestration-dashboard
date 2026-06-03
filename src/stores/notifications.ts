import { defineStore } from 'pinia'
import { ref } from 'vue'
import { notificationApi } from '@/api/notifications'

export const useNotificationStore = defineStore('notifications', () => {
  const unreadCount = ref(0)

  async function fetchCount() {
    try {
      const res = await notificationApi.unreadCount()
      unreadCount.value = res.data.data
    } catch { /* ignore */ }
  }

  function decrement(by = 1) {
    unreadCount.value = Math.max(0, unreadCount.value - by)
  }

  function reset() {
    unreadCount.value = 0
  }

  return { unreadCount, fetchCount, decrement, reset }
})
