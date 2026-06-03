<template>
  <div>
    <div class="flex items-center justify-between mb-6">
      <div>
        <h1 class="text-2xl font-bold text-slate-800">Notifications</h1>
        <p class="text-slate-500 text-sm mt-0.5">{{ unreadCount }} unread</p>
      </div>
      <Button label="Mark All Read" icon="pi pi-check-square" text @click="markAllRead" :disabled="unreadCount === 0" />
    </div>

    <div class="flex gap-3 mb-4">
      <Button :label="showUnreadOnly ? 'Show All' : 'Unread Only'" icon="pi pi-filter" text
              @click="toggleFilter" />
    </div>

    <div class="space-y-2">
      <div v-for="n in items" :key="n.id"
           :class="['bg-white rounded-xl border px-5 py-4 flex items-start gap-4 transition-colors',
                    n.read ? 'border-slate-200' : 'border-blue-200 bg-blue-50/30']">
        <div :class="['w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0',
                      severityBg(n.severity)]">
          <i :class="['pi', typeIcon(n.type), 'text-sm', severityText(n.severity)]" />
        </div>
        <div class="flex-1 min-w-0">
          <div class="flex items-center gap-2">
            <span class="font-semibold text-slate-800 text-sm">{{ n.title }}</span>
            <Tag :value="n.severity" :severity="severityTag(n.severity)" class="text-xs" />
            <Tag :value="n.type.replace(/_/g,' ')" severity="secondary" class="text-xs" />
          </div>
          <p v-if="n.body" class="text-slate-500 text-sm mt-0.5">{{ n.body }}</p>
          <p class="text-slate-400 text-xs mt-1">{{ formatDate(n.createdAt) }}</p>
        </div>
        <Button v-if="!n.read" icon="pi pi-check" text rounded size="small"
                v-tooltip="'Mark as read'" @click="markRead(n.id)" />
      </div>

      <div v-if="!loading && !items.length"
           class="text-center py-16 text-slate-400">
        <i class="pi pi-bell text-4xl mb-3 block" />
        No notifications
      </div>

      <div v-if="loading" class="flex justify-center py-10"><ProgressSpinner /></div>
    </div>

    <!-- Pagination -->
    <Paginator v-if="total > pageSize" :rows="pageSize" :total-records="total"
               @page="e => load(e.page)" class="mt-4" />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { notificationApi } from '@/api/notifications'
import type { NotificationResponse, NotificationType, NotificationSeverity } from '@/types'
import Button from 'primevue/button'
import Tag from 'primevue/tag'
import ProgressSpinner from 'primevue/progressspinner'
import Paginator from 'primevue/paginator'

const items         = ref<NotificationResponse[]>([])
const loading       = ref(false)
const total         = ref(0)
const unreadCount   = ref(0)
const pageSize      = 20
const showUnreadOnly = ref(false)

async function load(p = 0) {
  loading.value = true
  try {
    const [res, cnt] = await Promise.all([
      notificationApi.list({ page: p, size: pageSize, unreadOnly: showUnreadOnly.value }),
      notificationApi.unreadCount()
    ])
    items.value   = res.data.data.content
    total.value   = res.data.data.totalElements
    unreadCount.value = cnt.data.data
  } finally { loading.value = false }
}

async function markRead(id: string) {
  await notificationApi.markRead(id)
  const n = items.value.find(x => x.id === id)
  if (n) { n.read = true; unreadCount.value = Math.max(0, unreadCount.value - 1) }
}

async function markAllRead() {
  await notificationApi.markAllRead()
  items.value.forEach(n => n.read = true)
  unreadCount.value = 0
}

function toggleFilter() { showUnreadOnly.value = !showUnreadOnly.value; load(0) }

function typeIcon(t: NotificationType) {
  const m: Record<NotificationType, string> = {
    PROVIDER_DOWN: 'pi-server', HIGH_DECLINE_RATE: 'pi-chart-bar',
    WEBHOOK_DEAD_LETTER: 'pi-send', SETTLEMENT_COMPLETED: 'pi-money-bill',
    RECONCILIATION_MISMATCH: 'pi-file-excel'
  }
  return m[t] ?? 'pi-bell'
}

function severityBg(s: NotificationSeverity) {
  return { INFO: 'bg-blue-100', WARNING: 'bg-yellow-100', CRITICAL: 'bg-red-100' }[s]
}
function severityText(s: NotificationSeverity) {
  return { INFO: 'text-blue-600', WARNING: 'text-yellow-600', CRITICAL: 'text-red-600' }[s]
}
function severityTag(s: NotificationSeverity) {
  return { INFO: 'info', WARNING: 'warn', CRITICAL: 'danger' }[s]
}

function formatDate(d: string) {
  return new Date(d).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })
}

onMounted(() => load(0))
</script>
