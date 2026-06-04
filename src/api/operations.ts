import api from './axios'
import type {
  ApiResponse, PageResponse,
  PaymentResponse, WebhookEventResponse, RefundResponse,
  RefreshStatusResponse
} from '@/types'

export const operationsApi = {
  // ── Stuck payments ────────────────────────────────────────────────────────
  stuckPayments: (params?: object) =>
    api.get<ApiResponse<PageResponse<PaymentResponse>>>('/operations/stuck-payments', { params }),

  // ── Failed webhooks ───────────────────────────────────────────────────────
  failedWebhooks: (params?: object) =>
    api.get<ApiResponse<PageResponse<WebhookEventResponse>>>('/operations/failed-webhooks', { params }),

  // ── Failed refunds ────────────────────────────────────────────────────────
  failedRefunds: (params?: object) =>
    api.get<ApiResponse<PageResponse<RefundResponse>>>('/operations/failed-refunds', { params }),

  // ── Manual actions (require PAYMENT_MANAGE) ───────────────────────────────
  forceFail: (paymentId: string, note: string) =>
    api.post<ApiResponse<PaymentResponse>>(`/operations/payments/${paymentId}/force-fail`, { note }),

  refreshStatus: (paymentId: string, note: string) =>
    api.post<ApiResponse<RefreshStatusResponse>>(`/operations/payments/${paymentId}/refresh-status`, { note }),

  // ── Webhook resend (PAYMENT_VIEW) ─────────────────────────────────────────
  resendWebhook: (webhookEventId: string) =>
    api.post<ApiResponse<void>>(`/webhook-events/${webhookEventId}/resend`)
}
