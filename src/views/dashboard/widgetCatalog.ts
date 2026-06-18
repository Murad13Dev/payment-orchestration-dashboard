// ──────────────────────────────────────────────────────────────────────────────
//  WIDGET CATALOG — the single controlled source of truth for the dashboard.
//
//  Every widget the admin can place is defined here exactly once: its metadata,
//  which generic renderer draws it, where its data comes from (real config data vs
//  demo analytics), its default/min grid size and its optional settings.
//
//  This is intentionally a *closed* catalog (no arbitrary queries / custom charts)
//  so the system stays powerful but maintainable. Adding a widget = one entry here
//  + one case in widgetData.ts.
// ──────────────────────────────────────────────────────────────────────────────

export type WidgetRenderer = 'kpi' | 'chart' | 'table' | 'alerts' | 'health' | 'quickActions'
export type WidgetCategory = 'kpis' | 'setup' | 'analytics' | 'providers' | 'risk' | 'activity' | 'actions'
export type DataMode = 'real' | 'demo'

export interface WidgetSettingField {
  key: string
  label: string
  type: 'select' | 'toggle'
  options?: { label: string; value: string }[]
}

export interface WidgetDef {
  key:         string
  title:       string
  subtitle?:   string
  description: string              // shown in the help tooltip
  category:    WidgetCategory
  icon:        string              // pi-*
  renderer:    WidgetRenderer
  mode:        DataMode
  defaultSize: { w: number; h: number }
  minSize:     { w: number; h: number }
  settings?:   WidgetSettingField[]
  detailLink?: string              // "open detail page" target
}

export const CATEGORIES: { key: WidgetCategory; label: string; icon: string }[] = [
  { key: 'kpis',      label: 'Business KPIs',     icon: 'pi-chart-bar' },
  { key: 'setup',     label: 'Setup Health',      icon: 'pi-server' },
  { key: 'analytics', label: 'Payment Analytics', icon: 'pi-chart-line' },
  { key: 'providers', label: 'Provider Monitoring',icon: 'pi-sitemap' },
  { key: 'risk',      label: 'Risk & Alerts',     icon: 'pi-shield' },
  { key: 'activity',  label: 'Admin Activity',    icon: 'pi-history' },
  { key: 'actions',   label: 'Quick Actions',     icon: 'pi-bolt' },
]

// Common reusable settings
const dateRange: WidgetSettingField = {
  key: 'dateRange', label: 'Date range', type: 'select',
  options: [
    { label: 'Last 24 hours', value: '24h' },
    { label: 'Last 7 days',   value: '7d' },
    { label: 'Last 30 days',  value: '30d' },
    { label: 'Last 90 days',  value: '90d' },
  ],
}
const showTrend:    WidgetSettingField = { key: 'showTrend',  label: 'Show trend',    type: 'toggle' }
const showSubtitle: WidgetSettingField = { key: 'showSubtitle',label: 'Show subtitle', type: 'toggle' }
const chartType:    WidgetSettingField = {
  key: 'chartType', label: 'Chart type', type: 'select',
  options: [{ label: 'Donut', value: 'donut' }, { label: 'Bar', value: 'bar' }],
}
const limit: WidgetSettingField = {
  key: 'limit', label: 'Rows', type: 'select',
  options: [{ label: '5', value: '5' }, { label: '8', value: '8' }, { label: '12', value: '12' }],
}

const KPI  = { defaultSize: { w: 3, h: 3 }, minSize: { w: 2, h: 3 } }
const WIDE = { defaultSize: { w: 6, h: 5 }, minSize: { w: 3, h: 4 } }
const TALL = { defaultSize: { w: 6, h: 6 }, minSize: { w: 3, h: 4 } }

export const WIDGETS: WidgetDef[] = [
  // ── Business KPIs ─────────────────────────────────────────────────────────
  { key: 'total_payment_volume', title: 'Total Payment Volume', description: 'Total processed volume for the selected period.', category: 'kpis', icon: 'pi-dollar', renderer: 'kpi', mode: 'demo', settings: [dateRange, showTrend], ...KPI },
  { key: 'platform_revenue', title: 'Platform Revenue', subtitle: 'Estimated margin', description: 'Estimated platform margin earned on processed volume.', category: 'kpis', icon: 'pi-wallet', renderer: 'kpi', mode: 'demo', settings: [dateRange, showTrend], ...KPI },
  { key: 'approval_rate', title: 'Approval Rate', description: 'Share of payment attempts that were approved.', category: 'kpis', icon: 'pi-check-circle', renderer: 'kpi', mode: 'demo', settings: [dateRange, showTrend], ...KPI },
  { key: 'successful_payments', title: 'Successful Payments', description: 'Count of approved payments in the period.', category: 'kpis', icon: 'pi-verified', renderer: 'kpi', mode: 'demo', settings: [dateRange, showTrend], ...KPI },
  { key: 'failed_payments', title: 'Failed Payments', description: 'Count of declined / errored payments in the period.', category: 'kpis', icon: 'pi-times-circle', renderer: 'kpi', mode: 'demo', settings: [dateRange, showTrend], ...KPI },
  { key: 'avg_transaction_value', title: 'Avg Transaction Value', description: 'Average value per successful transaction.', category: 'kpis', icon: 'pi-chart-line', renderer: 'kpi', mode: 'demo', settings: [dateRange, showTrend], ...KPI },
  { key: 'pending_payments', title: 'Pending Payments', description: 'Payments awaiting a final result.', category: 'kpis', icon: 'pi-clock', renderer: 'kpi', mode: 'demo', settings: [dateRange, showTrend], ...KPI },
  { key: 'active_merchants', title: 'Active Merchants', description: 'Merchants currently in ACTIVE status.', category: 'kpis', icon: 'pi-building', renderer: 'kpi', mode: 'real', detailLink: '/business-entities', ...KPI },
  { key: 'active_shops', title: 'Active Shops', description: 'Shops currently in ACTIVE status.', category: 'kpis', icon: 'pi-shopping-bag', renderer: 'kpi', mode: 'real', detailLink: '/shops', ...KPI },

  // ── Setup Health (real config data) ───────────────────────────────────────
  { key: 'total_merchants', title: 'Total Merchants', description: 'All registered merchants.', category: 'setup', icon: 'pi-building', renderer: 'kpi', mode: 'real', detailLink: '/business-entities', ...KPI },
  { key: 'total_providers', title: 'Total Providers', description: 'All registered providers.', category: 'setup', icon: 'pi-server', renderer: 'kpi', mode: 'real', detailLink: '/business-entities', ...KPI },
  { key: 'total_shops', title: 'Total Shops', description: 'All shops across merchants.', category: 'setup', icon: 'pi-shop', renderer: 'kpi', mode: 'real', detailLink: '/shops', ...KPI },
  { key: 'total_terminals', title: 'Total PSP Terminals', description: 'All configured PSP terminals.', category: 'setup', icon: 'pi-tablet', renderer: 'kpi', mode: 'real', detailLink: '/terminals', ...KPI },
  { key: 'total_connectors', title: 'Total Connectors', description: 'All shop↔terminal connectors.', category: 'setup', icon: 'pi-link', renderer: 'kpi', mode: 'real', ...KPI },
  { key: 'total_api_keys', title: 'Total API Keys', description: 'All issued shop API keys.', category: 'setup', icon: 'pi-key', renderer: 'kpi', mode: 'real', detailLink: '/api-keys', ...KPI },
  { key: 'shops_without_connectors', title: 'Shops without Connectors', description: 'Active shops that cannot route payments — no active connector.', category: 'setup', icon: 'pi-exclamation-triangle', renderer: 'kpi', mode: 'real', detailLink: '/shops', ...KPI },
  { key: 'shops_without_api_keys', title: 'Shops without API Keys', description: 'Active shops with no active API key.', category: 'setup', icon: 'pi-exclamation-triangle', renderer: 'kpi', mode: 'real', detailLink: '/shops', ...KPI },
  { key: 'disabled_terminals', title: 'Disabled Terminals', description: 'PSP terminals currently disabled.', category: 'setup', icon: 'pi-ban', renderer: 'kpi', mode: 'real', detailLink: '/terminals', ...KPI },
  { key: 'checkout_options_without_connector', title: 'Checkout Options w/o Connector', description: 'Enabled checkout options with no linked connector.', category: 'setup', icon: 'pi-exclamation-triangle', renderer: 'kpi', mode: 'real', ...KPI },
  { key: 'shops_missing_webhook', title: 'Shops missing Webhook URL', description: 'Shops with no webhook URL configured.', category: 'setup', icon: 'pi-send', renderer: 'kpi', mode: 'real', detailLink: '/shops', ...KPI },
  { key: 'shops_missing_return_url', title: 'Shops missing Return URL', description: 'Shops with no return URL configured.', category: 'setup', icon: 'pi-reply', renderer: 'kpi', mode: 'real', detailLink: '/shops', ...KPI },
  { key: 'shop_setup_health', title: 'Shop Setup Health', description: 'Per-shop configuration completeness score.', category: 'setup', icon: 'pi-verified', renderer: 'table', mode: 'demo', detailLink: '/shops', ...WIDE },

  // ── Payment Analytics ─────────────────────────────────────────────────────
  { key: 'payment_volume_over_time', title: 'Payment Volume Over Time', description: 'Processed volume vs provider cost over time.', category: 'analytics', icon: 'pi-chart-line', renderer: 'chart', mode: 'demo', settings: [dateRange], ...WIDE },
  { key: 'successful_vs_failed', title: 'Successful vs Failed', description: 'Approved vs declined payments per bucket.', category: 'analytics', icon: 'pi-chart-bar', renderer: 'chart', mode: 'demo', settings: [dateRange], ...WIDE },
  { key: 'approval_rate_trend', title: 'Approval Rate Trend', description: 'Approval rate over the selected period.', category: 'analytics', icon: 'pi-chart-line', renderer: 'chart', mode: 'demo', settings: [dateRange], ...WIDE },
  { key: 'payment_method_distribution', title: 'Payment Method Distribution', description: 'Volume share by payment method.', category: 'analytics', icon: 'pi-credit-card', renderer: 'chart', mode: 'demo', settings: [chartType], ...WIDE },
  { key: 'country_distribution', title: 'Country Distribution', description: 'Volume share by customer country.', category: 'analytics', icon: 'pi-globe', renderer: 'chart', mode: 'demo', settings: [chartType], ...WIDE },
  { key: 'failed_transaction_reasons', title: 'Failed Transaction Reasons', description: 'Most common decline / failure reasons.', category: 'analytics', icon: 'pi-chart-bar', renderer: 'chart', mode: 'demo', ...WIDE },
  { key: 'revenue_margin_trend', title: 'Revenue / Margin Trend', description: 'Estimated platform margin over time.', category: 'analytics', icon: 'pi-chart-line', renderer: 'chart', mode: 'demo', settings: [dateRange], ...WIDE },
  { key: 'top_merchants_by_volume', title: 'Top Merchants by Volume', description: 'Highest-volume merchants for the period.', category: 'analytics', icon: 'pi-trophy', renderer: 'table', mode: 'demo', ...WIDE },
  { key: 'audit_log_timeline', title: 'Audit Log Timeline', description: 'Admin activity volume over the last 7 days (real).', category: 'analytics', icon: 'pi-chart-line', renderer: 'chart', mode: 'real', ...WIDE },
  { key: 'latest_transactions', title: 'Latest Transactions', description: 'Most recent payment attempts across the platform.', category: 'analytics', icon: 'pi-list', renderer: 'table', mode: 'demo', settings: [limit], ...TALL },

  // ── Provider Monitoring ───────────────────────────────────────────────────
  { key: 'provider_health', title: 'Provider Health', description: 'Per-provider approval, failure, latency and volume.', category: 'providers', icon: 'pi-heart', renderer: 'table', mode: 'demo', ...TALL },
  { key: 'provider_approval_ranking', title: 'Provider Approval Ranking', description: 'Providers ranked by approval rate.', category: 'providers', icon: 'pi-sort-amount-down', renderer: 'chart', mode: 'demo', ...WIDE },
  { key: 'provider_traffic_distribution', title: 'Provider Traffic Distribution', description: 'Share of traffic routed to each provider.', category: 'providers', icon: 'pi-share-alt', renderer: 'chart', mode: 'demo', settings: [chartType], ...WIDE },
  { key: 'provider_failure_rate', title: 'Provider Failure Rate', description: 'Failure rate per provider.', category: 'providers', icon: 'pi-chart-bar', renderer: 'chart', mode: 'demo', ...WIDE },
  { key: 'avg_provider_response_time', title: 'Avg Provider Response Time', description: 'Average gateway latency per provider.', category: 'providers', icon: 'pi-clock', renderer: 'table', mode: 'demo', ...WIDE },
  { key: 'terminal_state_overview', title: 'Terminal State Overview', description: 'Active vs disabled PSP terminals.', category: 'providers', icon: 'pi-sitemap', renderer: 'chart', mode: 'real', ...WIDE },
  { key: 'provider_error_summary', title: 'Provider Error Summary', description: 'Top error per provider with counts.', category: 'providers', icon: 'pi-exclamation-circle', renderer: 'table', mode: 'demo', ...WIDE },
  { key: 'slowest_providers', title: 'Slowest Providers', description: 'Providers with the highest latency.', category: 'providers', icon: 'pi-hourglass', renderer: 'table', mode: 'demo', ...WIDE },
  { key: 'terminal_health', title: 'Terminal Health', description: 'All PSP terminals and their status.', category: 'providers', icon: 'pi-tablet', renderer: 'table', mode: 'real', detailLink: '/terminals', ...TALL },

  // ── Risk & Alerts ─────────────────────────────────────────────────────────
  { key: 'risk_alerts', title: 'Risk Alerts', description: 'Active risk signals requiring attention.', category: 'risk', icon: 'pi-shield', renderer: 'alerts', mode: 'demo', ...TALL },
  { key: 'configuration_warnings', title: 'Configuration Warnings', description: 'Real misconfigurations detected across your setup.', category: 'risk', icon: 'pi-exclamation-triangle', renderer: 'alerts', mode: 'real', ...TALL },
  { key: 'risk_summary', title: 'Risk Summary', description: 'Distribution of orders by risk level.', category: 'risk', icon: 'pi-chart-pie', renderer: 'chart', mode: 'demo', settings: [chartType], ...WIDE },
  { key: 'country_restriction_summary', title: 'Country Restriction Summary', description: 'Blocked / restricted countries and reasons.', category: 'risk', icon: 'pi-flag', renderer: 'table', mode: 'demo', ...WIDE },
  { key: 'connector_filter_issues', title: 'Connector Filter Issues', description: 'Conflicting or incomplete connector filters.', category: 'risk', icon: 'pi-filter', renderer: 'alerts', mode: 'demo', ...WIDE },
  { key: 'failed_payment_spike', title: 'Failed Payment Spike', description: 'Detects unusual short-term failure spikes.', category: 'risk', icon: 'pi-bolt', renderer: 'kpi', mode: 'demo', ...KPI },
  { key: 'suspicious_activity', title: 'Suspicious Activity', description: 'Recent suspicious signals (velocity, mismatches).', category: 'risk', icon: 'pi-eye', renderer: 'table', mode: 'demo', ...WIDE },

  // ── Admin Activity (real) ─────────────────────────────────────────────────
  { key: 'recent_audit_logs', title: 'Recent Audit Logs', description: 'Latest admin actions across the platform.', category: 'activity', icon: 'pi-history', renderer: 'table', mode: 'real', detailLink: '/audit-logs', ...TALL },
  { key: 'recent_config_changes', title: 'Recent Configuration Changes', description: 'Latest create / update / status changes.', category: 'activity', icon: 'pi-pencil', renderer: 'table', mode: 'real', detailLink: '/audit-logs', ...WIDE },
  { key: 'api_key_events', title: 'API Key Events', description: 'Recent API key related audit events.', category: 'activity', icon: 'pi-key', renderer: 'table', mode: 'real', detailLink: '/audit-logs', ...WIDE },
  { key: 'recently_created_entities', title: 'Recently Created Merchants', description: 'Most recently registered merchants.', category: 'activity', icon: 'pi-plus-circle', renderer: 'table', mode: 'real', detailLink: '/business-entities', ...WIDE },

  // ── Operational Health (real composite) ───────────────────────────────────
  { key: 'operational_health', title: 'Operational Health', description: 'Setup quality at a glance: healthy, warning and critical checks.', category: 'setup', icon: 'pi-heart-fill', renderer: 'health', mode: 'real', defaultSize: { w: 12, h: 4 }, minSize: { w: 4, h: 3 } },

  // ── Quick Actions ─────────────────────────────────────────────────────────
  { key: 'quick_actions', title: 'Quick Actions', description: 'Jump straight into creating platform entities.', category: 'actions', icon: 'pi-bolt', renderer: 'quickActions', mode: 'real', defaultSize: { w: 12, h: 2 }, minSize: { w: 3, h: 2 } },
]

const WIDGET_MAP = new Map(WIDGETS.map(w => [w.key, w]))

export function getWidget(key: string): WidgetDef | undefined {
  return WIDGET_MAP.get(key)
}

/** Default settings object for a widget (sensible, useful defaults). */
export function defaultSettings(def: WidgetDef): Record<string, string | boolean> {
  const s: Record<string, string | boolean> = {}
  for (const f of def.settings ?? []) {
    if (f.key === 'dateRange') s[f.key] = '7d'
    else if (f.key === 'chartType') s[f.key] = 'donut'
    else if (f.key === 'limit') s[f.key] = '8'
    else if (f.type === 'toggle') s[f.key] = true
    else if (f.options?.length) s[f.key] = f.options[0].value
  }
  return s
}
