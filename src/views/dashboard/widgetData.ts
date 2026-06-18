// ──────────────────────────────────────────────────────────────────────────────
//  WIDGET DATA RESOLVER
//
//  The ONLY place that knows where a widget's data comes from. Widget components are
//  dumb renderers — they receive a typed payload from here. Real config data comes
//  from the /summary response; demo analytics come from ./demo. To wire a real
//  backend later, replace the relevant `case` with an API call — nothing else changes.
// ──────────────────────────────────────────────────────────────────────────────

import type { DashboardStats } from '@/api/dashboard'
import type { WidgetDef } from './widgetCatalog'
import * as demo from './demo'
import type { DateRange } from './demo'

// ── Payload types ───────────────────────────────────────────────────────────────

export interface KpiData {
  value: string; label: string; icon: string; tone: KpiTone
  trend?: 'up' | 'down' | 'warning'; change?: string; changeLabel?: string
  spark?: number[]; showTrend?: boolean
}
export type KpiTone = 'blue' | 'green' | 'red' | 'amber' | 'purple' | 'teal' | 'slate'

export interface ChartSeries { label: string; color: string; data: number[] }
export interface ChartSegment { label: string; value: number; color: string }
export interface ChartData {
  type: 'line' | 'bar' | 'donut'
  labels?: string[]
  series?: ChartSeries[]
  segments?: ChartSegment[]
  valuePrefix?: string; valueSuffix?: string
  centerValue?: string; centerLabel?: string
  stacked?: boolean
}

export interface TableColumn { key: string; label: string; align?: 'left' | 'right'; badge?: boolean }
export interface TableData { columns: TableColumn[]; rows: Record<string, any>[] }

export interface AlertItem { severity: 'HIGH' | 'MEDIUM' | 'LOW'; title: string; entity?: string; reason?: string; link?: string }
export interface AlertData { items: AlertItem[] }

export interface HealthItem { label: string; level: 'healthy' | 'warning' | 'critical' }
export interface HealthData { healthy: number; warning: number; critical: number; items: HealthItem[] }

export type WidgetPayload = KpiData | ChartData | TableData | AlertData | HealthData | null

export interface ResolveContext {
  summary: DashboardStats | null
  currency: string
  dateRange: DateRange
  nonce: number
}

export interface ResolvedWidget { payload: WidgetPayload; empty: boolean }

// ── Helpers ─────────────────────────────────────────────────────────────────────

function range(def: WidgetDef, settings: Record<string, any>, ctx: ResolveContext): DateRange {
  return (settings.dateRange as DateRange) || ctx.dateRange || '7d'
}

function warningCount(summary: DashboardStats | null, type: string): number {
  return Number(summary?.warnings?.find(w => w.type === type)?.count ?? 0)
}

function countTone(n: number): KpiTone {
  return n > 0 ? 'amber' : 'green'
}

function kpi(label: string, value: string | number, icon: string, tone: KpiTone, extra: Partial<KpiData> = {}): KpiData {
  return { label, value: String(value), icon, tone, showTrend: true, ...extra }
}

function demoKpi(def: WidgetDef, settings: Record<string, any>, ctx: ResolveContext, tone: KpiTone): KpiData {
  const k = demo.demoKpis[def.key]
  const value = k?.money ? demo.money(k.raw, ctx.currency) : (k?.display ?? '—') + (k?.suffix ?? '')
  return {
    label: def.title, icon: def.icon, tone, value,
    trend: k?.trend, change: k?.change, changeLabel: k?.changeLabel, spark: k?.spark,
    showTrend: settings.showTrend !== false,
  }
}

function donut(segments: demo.DonutSegment[] | ChartSegment[], center?: { value: string; label: string }): ChartData {
  return { type: 'donut', segments, valueSuffix: '%', centerValue: center?.value, centerLabel: center?.label }
}

const STATUS_TONE: Record<string, string> = {
  ACTIVE: 'success', ENABLED: 'success', SUCCESS: 'success',
  DISABLED: 'danger', FAILED: 'danger', INACTIVE: 'warn',
  PENDING: 'warn', REFUNDED: 'neutral',
}

function fmtAction(a: string) { return a.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, c => c.toUpperCase()) }
function fmtTime(iso: string) {
  const d = new Date(iso); const diff = Math.floor((Date.now() - d.getTime()) / 1000)
  if (diff < 60) return `${diff}s ago`
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

// ── Main resolver ─────────────────────────────────────────────────────────────

export function resolveWidget(def: WidgetDef, settings: Record<string, any>, ctx: ResolveContext): ResolvedWidget {
  const s = ctx.summary
  const c = s?.counters
  const j = ctx.nonce
  const cur = ctx.currency
  const isBar = settings.chartType === 'bar'

  const wrap = (payload: WidgetPayload, empty = false): ResolvedWidget => ({ payload, empty })

  switch (def.key) {
    // ── Real KPIs (config / setup) ──────────────────────────────────────────
    case 'total_merchants':   return wrap(kpi('Total Merchants', c?.merchants ?? 0, def.icon, 'blue'))
    case 'total_providers':   return wrap(kpi('Total Providers', c?.providers ?? 0, def.icon, 'purple'))
    case 'total_shops':       return wrap(kpi('Total Shops', c?.shops ?? 0, def.icon, 'teal'))
    case 'total_terminals':   return wrap(kpi('Total Terminals', c?.terminals ?? 0, def.icon, 'blue'))
    case 'total_connectors':  return wrap(kpi('Total Connectors', c?.connectors ?? 0, def.icon, 'teal'))
    case 'total_api_keys':    return wrap(kpi('Total API Keys', c?.apiKeys ?? 0, def.icon, 'purple'))
    case 'active_merchants':  return wrap(kpi('Active Merchants', c?.merchants ?? 0, def.icon, 'blue'))
    case 'active_shops':      return wrap(kpi('Active Shops', c?.activeShops ?? 0, def.icon, 'green', { changeLabel: `${c?.inactiveShops ?? 0} inactive`, change: '' }))
    case 'disabled_terminals': {
      const n = c?.disabledTerminals ?? 0
      return wrap(kpi('Disabled Terminals', n, def.icon, countTone(n)))
    }
    case 'shops_without_connectors': { const n = warningCount(s, 'SHOPS_WITHOUT_CONNECTORS'); return wrap(kpi('Shops without Connectors', n, def.icon, n > 0 ? 'red' : 'green')) }
    case 'shops_without_api_keys':   { const n = warningCount(s, 'ACTIVE_SHOPS_WITHOUT_API_KEYS'); return wrap(kpi('Shops without API Keys', n, def.icon, n > 0 ? 'red' : 'green')) }
    case 'checkout_options_without_connector': { const n = warningCount(s, 'CHECKOUT_OPTIONS_WITHOUT_CONNECTOR'); return wrap(kpi('Checkout Options w/o Connector', n, def.icon, countTone(n))) }
    case 'shops_missing_webhook':    { const n = warningCount(s, 'SHOPS_MISSING_WEBHOOK'); return wrap(kpi('Shops missing Webhook', n, def.icon, countTone(n))) }
    case 'shops_missing_return_url': { const n = warningCount(s, 'SHOPS_MISSING_RETURN_URL'); return wrap(kpi('Shops missing Return URL', n, def.icon, countTone(n))) }

    // ── Demo KPIs ───────────────────────────────────────────────────────────
    case 'total_payment_volume': return wrap(demoKpi(def, settings, ctx, 'blue'))
    case 'platform_revenue':     return wrap(demoKpi(def, settings, ctx, 'teal'))
    case 'approval_rate':        return wrap(demoKpi(def, settings, ctx, 'green'))
    case 'successful_payments':  return wrap(demoKpi(def, settings, ctx, 'green'))
    case 'failed_payments':      return wrap(demoKpi(def, settings, ctx, 'red'))
    case 'avg_transaction_value':return wrap(demoKpi(def, settings, ctx, 'purple'))
    case 'pending_payments':     return wrap(demoKpi(def, settings, ctx, 'amber'))
    case 'failed_payment_spike': return wrap(demoKpi(def, settings, ctx, 'amber'))

    // ── Real charts ─────────────────────────────────────────────────────────
    case 'terminal_state_overview': {
      const active = (c?.terminals ?? 0) - (c?.disabledTerminals ?? 0)
      const disabled = c?.disabledTerminals ?? 0
      const empty = (c?.terminals ?? 0) === 0
      return wrap(donut(
        [{ label: 'Active', value: Math.max(0, active), color: '#4ade80' }, { label: 'Disabled', value: disabled, color: '#f87171' }],
        { value: String(c?.terminals ?? 0), label: 'Terminals' },
      ), empty)
    }
    case 'audit_log_timeline': {
      const pts = s?.activityChart ?? []
      const empty = pts.every(p => p.count === 0)
      return wrap({
        type: 'line',
        labels: pts.map(p => new Date(p.date).toLocaleDateString('en-US', { weekday: 'short' })),
        series: [{ label: 'Admin actions', color: '#60a5fa', data: pts.map(p => p.count) }],
      }, empty)
    }

    // ── Demo charts ─────────────────────────────────────────────────────────
    case 'payment_volume_over_time': { const d = demo.paymentVolumeOverTime(range(def, settings, ctx), cur, j); return wrap({ type: 'line', labels: d.labels, series: d.series, valuePrefix: '$', valueSuffix: d.unit }) }
    case 'revenue_margin_trend':     { const d = demo.revenueMarginTrend(range(def, settings, ctx), cur, j); return wrap({ type: 'line', labels: d.labels, series: d.series, valuePrefix: '$', valueSuffix: d.unit }) }
    case 'approval_rate_trend':      { const d = demo.approvalRateTrend(range(def, settings, ctx), j); return wrap({ type: 'line', labels: d.labels, series: d.series, valueSuffix: '%' }) }
    case 'successful_vs_failed':     { const d = demo.successfulVsFailed(range(def, settings, ctx), j); return wrap({ type: 'bar', labels: d.labels, series: d.series, stacked: false }) }
    case 'payment_method_distribution': return wrap(isBar ? barFromSegments(demo.paymentMethodDistribution) : donut(demo.paymentMethodDistribution))
    case 'country_distribution':        return wrap(isBar ? barFromSegments(demo.countryDistribution) : donut(demo.countryDistribution))
    case 'provider_traffic_distribution': return wrap(isBar ? barFromSegments(demo.providerTrafficDistribution) : donut(demo.providerTrafficDistribution))
    case 'risk_summary':               return wrap(isBar ? barFromSegments(demo.riskSummary) : donut(demo.riskSummary))
    case 'failed_transaction_reasons': return wrap(barFromSegments(demo.failedTransactionReasons, '%'))
    case 'provider_approval_ranking':  return wrap(barFromSegments(demo.providerApprovalRanking, '%'))
    case 'provider_failure_rate':      return wrap(barFromSegments(demo.providerFailureRate(j), '%'))

    // ── Real tables ─────────────────────────────────────────────────────────
    case 'terminal_health': {
      const rows = (s?.terminalHealth ?? []).map(t => ({ name: t.name, provider: t.providerName, status: t.status, tone: STATUS_TONE[t.status] ?? 'neutral' }))
      return wrap({ columns: [{ key: 'name', label: 'Terminal' }, { key: 'provider', label: 'Provider' }, { key: 'status', label: 'Status', align: 'right', badge: true }], rows }, rows.length === 0)
    }
    case 'recently_created_entities': {
      const rows = (s?.topMerchants ?? []).map(m => ({ name: m.name, meta: `${m.country || '—'} · ${m.shopCount} shop(s)`, status: m.status, tone: STATUS_TONE[m.status] ?? 'neutral' }))
      return wrap({ columns: [{ key: 'name', label: 'Merchant' }, { key: 'meta', label: 'Detail' }, { key: 'status', label: 'Status', align: 'right', badge: true }], rows }, rows.length === 0)
    }
    case 'recent_audit_logs': {
      const rows = (s?.recentActivity ?? []).map(a => ({ action: fmtAction(a.action), entity: a.entityType.replace(/_/g, ' ').toLowerCase(), actor: a.actorEmail, time: fmtTime(a.createdAt) }))
      return wrap({ columns: [{ key: 'action', label: 'Action' }, { key: 'entity', label: 'Entity' }, { key: 'actor', label: 'Admin' }, { key: 'time', label: 'When', align: 'right' }], rows }, rows.length === 0)
    }
    case 'recent_config_changes': {
      const rows = (s?.recentActivity ?? []).filter(a => ['CREATE', 'UPDATE', 'STATUS_CHANGED'].includes(a.action))
        .map(a => ({ action: fmtAction(a.action), entity: a.entityType.replace(/_/g, ' ').toLowerCase(), actor: a.actorEmail, time: fmtTime(a.createdAt) }))
      return wrap({ columns: [{ key: 'action', label: 'Change' }, { key: 'entity', label: 'Entity' }, { key: 'actor', label: 'Admin' }, { key: 'time', label: 'When', align: 'right' }], rows }, rows.length === 0)
    }
    case 'api_key_events': {
      const rows = (s?.recentActivity ?? []).filter(a => a.entityType === 'API_KEY')
        .map(a => ({ action: fmtAction(a.action), actor: a.actorEmail, time: fmtTime(a.createdAt) }))
      return wrap({ columns: [{ key: 'action', label: 'Event' }, { key: 'actor', label: 'Admin' }, { key: 'time', label: 'When', align: 'right' }], rows }, rows.length === 0)
    }

    // ── Demo tables ─────────────────────────────────────────────────────────
    case 'latest_transactions': {
      const rows = demo.latestTransactions(Number(settings.limit ?? 8), cur, j)
      return wrap({ columns: [{ key: 'id', label: 'Txn' }, { key: 'merchant', label: 'Merchant' }, { key: 'amount', label: 'Amount', align: 'right' }, { key: 'provider', label: 'Provider' }, { key: 'status', label: 'Status', align: 'right', badge: true }], rows })
    }
    case 'provider_health': {
      const rows = demo.providerHealth(j)
      return wrap({ columns: [{ key: 'provider', label: 'Provider' }, { key: 'approval', label: 'Approval %', align: 'right' }, { key: 'latency', label: 'Latency', align: 'right' }, { key: 'volume', label: 'Volume', align: 'right' }, { key: 'health', label: 'Health', align: 'right', badge: true }], rows })
    }
    case 'avg_provider_response_time': {
      const rows = demo.providerHealth(j).map(p => ({ provider: p.provider, latency: p.latency, health: p.health, tone: p.tone }))
      return wrap({ columns: [{ key: 'provider', label: 'Provider' }, { key: 'latency', label: 'Avg Latency', align: 'right' }, { key: 'health', label: 'Status', align: 'right', badge: true }], rows })
    }
    case 'slowest_providers': {
      const rows = demo.slowestProviders(j)
      return wrap({ columns: [{ key: 'provider', label: 'Provider' }, { key: 'latency', label: 'Latency', align: 'right' }, { key: 'health', label: 'Status', align: 'right', badge: true }], rows })
    }
    case 'provider_error_summary': {
      const rows = demo.providerErrors(j)
      return wrap({ columns: [{ key: 'provider', label: 'Provider' }, { key: 'topError', label: 'Top Error' }, { key: 'count', label: 'Count', align: 'right' }], rows })
    }
    case 'top_merchants_by_volume': {
      const rows = demo.topMerchantsByVolume(cur, j)
      return wrap({ columns: [{ key: 'merchant', label: 'Merchant' }, { key: 'volume', label: 'Volume', align: 'right' }, { key: 'share', label: 'Share', align: 'right' }, { key: 'risk', label: 'Risk', align: 'right', badge: true }], rows })
    }
    case 'shop_setup_health': {
      const rows = demo.shopSetupHealth(j)
      return wrap({ columns: [{ key: 'shop', label: 'Shop' }, { key: 'score', label: 'Score', align: 'right' }, { key: 'issues', label: 'Issues' }, { key: 'health', label: 'Status', align: 'right', badge: true }], rows })
    }
    case 'country_restriction_summary': {
      const rows = demo.countryRestrictionSummary()
      return wrap({ columns: [{ key: 'country', label: 'Country' }, { key: 'reason', label: 'Reason' }, { key: 'state', label: 'State', align: 'right', badge: true }], rows: rows.map(r => ({ ...r, health: r.state })) })
    }
    case 'suspicious_activity': {
      const rows = demo.suspiciousActivity()
      return wrap({ columns: [{ key: 'actor', label: 'Actor' }, { key: 'detail', label: 'Signal' }, { key: 'entity', label: 'Entity' }, { key: 'time', label: 'When', align: 'right' }], rows })
    }

    // ── Alerts ──────────────────────────────────────────────────────────────
    case 'configuration_warnings': {
      const items: AlertItem[] = (s?.warnings ?? []).map(w => ({ severity: w.severity, title: w.message, entity: w.type.replace(/_/g, ' ').toLowerCase(), link: '/shops' }))
      return wrap({ items }, items.length === 0)
    }
    case 'risk_alerts':            return wrap({ items: demo.riskAlerts() as AlertItem[] })
    case 'connector_filter_issues':return wrap({ items: demo.connectorFilterIssues() as AlertItem[] })

    // ── Health ──────────────────────────────────────────────────────────────
    case 'operational_health':     return wrap(buildHealth(s))

    // ── Quick actions (renderer handles content) ─────────────────────────────
    case 'quick_actions':          return wrap(null)

    default:                       return wrap(null, true)
  }
}

function barFromSegments(segments: ChartSegment[], suffix?: string): ChartData {
  return { type: 'bar', labels: segments.map(s => s.label), series: [{ label: 'value', color: '#60a5fa', data: segments.map(s => s.value) }], segments, valueSuffix: suffix }
}

function buildHealth(s: DashboardStats | null): HealthData {
  const items: HealthItem[] = []
  for (const w of s?.warnings ?? []) {
    items.push({ label: w.message, level: w.severity === 'HIGH' ? 'critical' : w.severity === 'MEDIUM' ? 'warning' : 'warning' })
  }
  // Positive checks derived from real counters
  const c = s?.counters
  if (c) {
    if ((c.disabledTerminals ?? 0) === 0) items.push({ label: 'All PSP terminals are active', level: 'healthy' })
    if (!warningCount(s, 'SHOPS_WITHOUT_CONNECTORS')) items.push({ label: 'All shops have an active connector', level: 'healthy' })
    if (!warningCount(s, 'ACTIVE_SHOPS_WITHOUT_API_KEYS')) items.push({ label: 'All active shops have API keys', level: 'healthy' })
    items.push({ label: `${c.activeShops} active shop(s) configured`, level: 'healthy' })
  }
  return {
    critical: items.filter(i => i.level === 'critical').length,
    warning: items.filter(i => i.level === 'warning').length,
    healthy: items.filter(i => i.level === 'healthy').length,
    items,
  }
}
