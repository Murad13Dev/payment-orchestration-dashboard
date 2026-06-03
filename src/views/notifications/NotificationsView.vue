<template>
  <div>
    <!-- Header -->
    <div class="flex items-center justify-between mb-6">
      <div>
        <h1 class="page-title">Notifications</h1>
        <p class="text-slate-500 text-sm mt-0.5">
          <span v-if="notifStore.unreadCount > 0" class="text-blue-600 font-semibold">{{ notifStore.unreadCount }} unread</span>
          <span v-else class="text-slate-400">All caught up</span>
        </p>
      </div>
      <div class="flex gap-2">
        <button @click="showUnreadOnly = !showUnreadOnly; load(0)"
                :class="['flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all',
                         showUnreadOnly ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200']">
          <i class="pi pi-filter text-xs" />
          {{ showUnreadOnly ? 'Unread only' : 'All' }}
        </button>
        <button v-if="notifStore.unreadCount > 0"
                @click="markAllRead"
                class="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 text-sm font-medium transition-all">
          <i class="pi pi-check-square text-xs" />
          Mark all read
        </button>
      </div>
    </div>

    <div v-if="loading && !items.length" class="flex justify-center py-20">
      <div class="w-8 h-8 border-2 border-blue-500/20 border-t-blue-500 rounded-full animate-spin" />
    </div>

    <div v-else-if="!items.length" class="card">
      <div class="flex flex-col items-center py-20 text-slate-400">
        <div class="w-20 h-20 rounded-2xl bg-slate-100 flex items-center justify-center mb-5">
          <i class="pi pi-bell text-3xl text-slate-300" />
        </div>
        <p class="font-semibold text-slate-600 text-lg">You're all caught up!</p>
        <p class="text-sm mt-1">No {{ showUnreadOnly ? 'unread ' : '' }}notifications</p>
      </div>
    </div>

    <div v-else class="space-y-2">
      <TransitionGroup name="slide-up">
        <div v-for="n in items" :key="n.id"
             :class="['card overflow-hidden transition-all duration-200',
                      !n.read ? 'border-l-4' : '',
                      !n.read && n.severity === 'CRITICAL' ? 'border-l-red-500' :
                      !n.read && n.severity === 'WARNING'  ? 'border-l-amber-500' :
                      !n.read ? 'border-l-blue-500' : '']">

          <!-- Clickable area (if has navigation target) -->
          <div :class="['flex items-start gap-4 p-5',
                        navTarget(n) ? 'cursor-pointer hover:bg-slate-50 transition-colors' : '']"
               @click="navTarget(n) && handleClick(n)">

            <!-- Severity icon -->
            <div :class="['w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0',
                          severityBg(n.severity)]">
              <i :class="['pi text-sm', typeIcon(n.type), severityIconColor(n.severity)]" />
            </div>

            <!-- Content -->
            <div class="flex-1 min-w-0">
              <div class="flex flex-wrap items-center gap-2 mb-1">
                <span class="font-semibold text-slate-800 text-sm">{{ n.title }}</span>
                <span :class="['inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold',
                               n.severity === 'CRITICAL' ? 'bg-red-100 text-red-700' :
                               n.severity === 'WARNING'  ? 'bg-amber-100 text-amber-700' :
                                                           'bg-blue-100 text-blue-700']">
                  {{ n.severity }}
                </span>
              </div>
              <p v-if="n.body" class="text-slate-500 text-sm leading-relaxed">{{ n.body }}</p>

              <!-- Navigation hint -->
              <div v-if="navTarget(n)" class="flex items-center gap-1 mt-2">
                <span class="text-xs text-blue-600 font-medium">{{ navLabel(n) }}</span>
                <i class="pi pi-arrow-up-right text-xs text-blue-500" />
              </div>

              <p class="text-slate-400 text-xs mt-1.5 flex items-center gap-1">
                <i class="pi pi-clock text-xs" />
                {{ formatDate(n.createdAt) }}
              </p>
            </div>

            <!-- Actions -->
            <div class="flex items-center gap-1 flex-shrink-0">
              <button v-if="!n.read"
                      @click.stop="markRead(n.id)"
                      class="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-blue-600 transition-colors"
                      v-tooltip="'Mark as read'">
                <i class="pi pi-check text-xs" />
              </button>
              <button v-if="navTarget(n)"
                      @click.stop="handleClick(n)"
                      class="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                      v-tooltip="'Go to'">
                <i class="pi pi-external-link text-xs" />
              </button>
              <div v-if="n.read && !navTarget(n)" class="w-2 h-2 rounded-full bg-slate-200 mx-3" />
            </div>
          </div>
        </div>
      </TransitionGroup>
    </div>

    <Paginator v-if="total > pageSize" :rows="pageSize" :total-records="total"
               @page="e => load(e.page)" class="mt-4" />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { notificationApi } from '@/api/notifications'
import { useNotificationStore } from '@/stores/notifications'
import type { NotificationResponse, NotificationType, NotificationSeverity } from '@/types'
import Paginator from 'primevue/paginator'

const router         = useRouter()
const notifStore     = useNotificationStore()
const items          = ref<NotificationResponse[]>([])
const loading        = ref(false)
const total          = ref(0)
const pageSize       = 20
const showUnreadOnly = ref(false)

// ── Navigation mapping ─────────────────────────────────────────────────────

function navTarget(n: NotificationResponse): string | null {
  switch (n.type as NotificationType) {
    case 'SETTLEMENT_COMPLETED':
      return '/settlements'
    case 'HIGH_DECLINE_RATE':
      return '/payments?status=DECLINED'
    case 'WEBHOOK_DEAD_LETTER':
      return '/payments?status=SUCCEEDED'   // go to payments for context
    case 'RECONCILIATION_MISMATCH':
      return n.referenceId
        ? `/reconciliation?importId=${n.referenceId}`
        : '/reconciliation'
    case 'PROVIDER_DOWN':
      return '/payments?status=FAILED'
    default:
      return null
  }
}

function navLabel(n: NotificationResponse): string {
  switch (n.type as NotificationType) {
    case 'SETTLEMENT_COMPLETED':    return 'View settlements'
    case 'HIGH_DECLINE_RATE':       return 'View declined payments'
    case 'WEBHOOK_DEAD_LETTER':     return 'View payments'
    case 'RECONCILIATION_MISMATCH': return 'View reconciliation import'
    case 'PROVIDER_DOWN':           return 'View failed payments'
    default:                        return 'View'
  }
}

async function handleClick(n: NotificationResponse) {
  const target = navTarget(n)
  if (!target) return
  if (!n.read) {
    await notificationApi.markRead(n.id)
    n.read = true
    notifStore.decrement()
  }
  router.push(target)
}

// ── Data loading ───────────────────────────────────────────────────────────

async function load(p = 0) {
  loading.value = true
  try {
    const res = await notificationApi.list({ page: p, size: pageSize, unreadOnly: showUnreadOnly.value })
    items.value = res.data.data.content
    total.value = res.data.data.totalElements
    await notifStore.fetchCount()   // sync with server truth
  } finally { loading.value = false }
}

async function markRead(id: string) {
  await notificationApi.markRead(id)
  const n = items.value.find(x => x.id === id)
  if (n && !n.read) { n.read = true; notifStore.decrement() }
}

async function markAllRead() {
  await notificationApi.markAllRead()
  const wasUnread = items.value.filter(n => !n.read).length
  items.value.forEach(n => { n.read = true })
  notifStore.decrement(wasUnread)
}

// ── Helpers ────────────────────────────────────────────────────────────────

function typeIcon(t: NotificationType) {
  return {
    PROVIDER_DOWN:            'pi-server',
    HIGH_DECLINE_RATE:        'pi-chart-bar',
    WEBHOOK_DEAD_LETTER:      'pi-send',
    SETTLEMENT_COMPLETED:     'pi-money-bill',
    RECONCILIATION_MISMATCH:  'pi-file-excel'
  }[t] ?? 'pi-bell'
}

function severityBg(s: NotificationSeverity) {
  return { INFO: 'bg-blue-50', WARNING: 'bg-amber-50', CRITICAL: 'bg-red-50' }[s]
}

function severityIconColor(s: NotificationSeverity) {
  return { INFO: 'text-blue-500', WARNING: 'text-amber-500', CRITICAL: 'text-red-500' }[s]
}

function formatDate(d: string) {
  const diff = (Date.now() - new Date(d).getTime()) / 1000
  if (diff < 60)    return 'Just now'
  if (diff < 3600)  return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}

onMounted(() => load(0))
</script>
