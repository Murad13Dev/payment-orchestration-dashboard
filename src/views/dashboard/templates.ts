// ──────────────────────────────────────────────────────────────────────────────
//  DASHBOARD TEMPLATES
//
//  A template is just a starting arrangement of catalog widgets. The admin can apply
//  one and then customize freely. Positions are authored for the 12-column desktop
//  grid; the responsive engine reflows them for tablet / mobile.
// ──────────────────────────────────────────────────────────────────────────────

export interface PlacedWidget {
  widgetKey: string
  x: number
  y: number
  w: number
  h: number
}

export interface DashboardTemplate {
  id:          string
  name:        string
  description: string
  icon:        string
  widgets:     PlacedWidget[]
}

/** Helper: lay widgets out left-to-right in rows of 12 cols, given [key, w, h]. */
function row(y: number, items: [string, number, number][]): PlacedWidget[] {
  let x = 0
  return items.map(([widgetKey, w, h]) => {
    if (x + w > 12) x = 0
    const placed = { widgetKey, x, y, w, h }
    x += w
    return placed
  })
}

export const DEFAULT_TEMPLATE_ID = 'default'

export const DEFAULT_TEMPLATE: DashboardTemplate = {
  id:          DEFAULT_TEMPLATE_ID,
  name:        'Default Overview',
  description: 'A polished, useful overview for first-time users.',
  icon:        'pi-th-large',
  widgets: [
    ...row(0,  [['total_payment_volume', 3, 3], ['approval_rate', 3, 3], ['successful_payments', 3, 3], ['active_merchants', 3, 3]]),
    ...row(2,  [['operational_health', 12, 4]]),
    ...row(6,  [['payment_volume_over_time', 6, 5], ['approval_rate_trend', 6, 5]]),
    ...row(11, [['provider_health', 6, 6], ['latest_transactions', 6, 6]]),
    ...row(17, [['risk_alerts', 6, 6], ['recent_audit_logs', 6, 6]]),
    ...row(23, [['quick_actions', 12, 2]]),
  ],
}

export const TEMPLATES: DashboardTemplate[] = [
  {
    id: 'executive_overview',
    name: 'Executive Overview',
    description: 'High-level business health for leadership.',
    icon: 'pi-briefcase',
    widgets: [
      ...row(0,  [['total_payment_volume', 3, 3], ['approval_rate', 3, 3], ['platform_revenue', 3, 3], ['active_merchants', 3, 3]]),
      ...row(2,  [['payment_volume_over_time', 8, 5], ['risk_summary', 4, 5]]),
      ...row(7,  [['revenue_margin_trend', 6, 5], ['provider_traffic_distribution', 6, 5]]),
      ...row(12, [['top_merchants_by_volume', 12, 5]]),
    ],
  },
  {
    id: 'operations_monitoring',
    name: 'Operations Monitoring',
    description: 'Daily payment operations at a glance.',
    icon: 'pi-desktop',
    widgets: [
      ...row(0,  [['successful_payments', 3, 3], ['failed_payments', 3, 3], ['pending_payments', 3, 3], ['approval_rate', 3, 3]]),
      ...row(2,  [['approval_rate_trend', 6, 5], ['failed_transaction_reasons', 6, 5]]),
      ...row(7,  [['latest_transactions', 12, 6]]),
      ...row(13, [['provider_health', 6, 6], ['terminal_health', 6, 6]]),
      ...row(19, [['configuration_warnings', 12, 4]]),
    ],
  },
  {
    id: 'provider_performance',
    name: 'Provider Performance',
    description: 'Monitor PSP / provider quality.',
    icon: 'pi-sitemap',
    widgets: [
      ...row(0,  [['provider_approval_ranking', 6, 5], ['provider_failure_rate', 6, 5]]),
      ...row(5,  [['avg_provider_response_time', 6, 5], ['provider_traffic_distribution', 6, 5]]),
      ...row(10, [['disabled_terminals', 3, 3], ['terminal_state_overview', 9, 5]]),
      ...row(15, [['slowest_providers', 6, 5], ['provider_error_summary', 6, 5]]),
    ],
  },
  {
    id: 'merchant_shop',
    name: 'Merchant / Shop Management',
    description: 'Control merchants and shops.',
    icon: 'pi-building',
    widgets: [
      ...row(0,  [['active_merchants', 3, 3], ['active_shops', 3, 3], ['shops_without_connectors', 3, 3], ['shops_without_api_keys', 3, 3]]),
      ...row(2,  [['shops_missing_webhook', 3, 3], ['shops_missing_return_url', 3, 3]]),
      ...row(4,  [['recently_created_entities', 6, 5], ['shop_setup_health', 6, 5]]),
      ...row(9,  [['operational_health', 12, 4]]),
    ],
  },
  {
    id: 'risk_configuration',
    name: 'Risk & Configuration',
    description: 'Detect dangerous setup and risk signals.',
    icon: 'pi-shield',
    widgets: [
      ...row(0,  [['failed_payment_spike', 3, 3], ['checkout_options_without_connector', 3, 3], ['disabled_terminals', 3, 3], ['shops_without_connectors', 3, 3]]),
      ...row(2,  [['risk_alerts', 6, 6], ['configuration_warnings', 6, 6]]),
      ...row(8,  [['country_restriction_summary', 6, 5], ['connector_filter_issues', 6, 5]]),
      ...row(13, [['suspicious_activity', 6, 5], ['audit_log_timeline', 6, 5]]),
    ],
  },
]

export const ALL_TEMPLATES = [DEFAULT_TEMPLATE, ...TEMPLATES]

export function getTemplate(id: string): DashboardTemplate {
  return ALL_TEMPLATES.find(t => t.id === id) ?? DEFAULT_TEMPLATE
}
