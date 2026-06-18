// ──────────────────────────────────────────────────────────────────────────────
//  DEMO ANALYTICS DATA
//
//  Everything in this file is *simulated*. It exists only because the platform has
//  no real transaction data yet. It is intentionally isolated from real config data
//  so it can be deleted / swapped for real backend endpoints without touching any
//  widget component. Each export maps 1:1 to a widget `dataKey`.
//
//  When real APIs arrive: replace the matching case in `widgetData.ts` with an API
//  call — the widget components never import this file directly.
// ──────────────────────────────────────────────────────────────────────────────

export type DateRange = '24h' | '7d' | '30d' | '90d'

/** Deterministic pseudo-random so the dashboard looks stable between renders. */
function seeded(seed: number) {
  let s = seed % 2147483647
  if (s <= 0) s += 2147483646
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}

const rangeLabels: Record<DateRange, string[]> = {
  '24h': Array.from({ length: 12 }, (_, i) => `${String(i * 2).padStart(2, '0')}:00`),
  '7d':  ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  '30d': Array.from({ length: 30 }, (_, i) => `${i + 1}`),
  '90d': ['Wk1', 'Wk2', 'Wk3', 'Wk4', 'Wk5', 'Wk6', 'Wk7', 'Wk8', 'Wk9', 'Wk10', 'Wk11', 'Wk12'],
}

function series(range: DateRange, base: number, variance: number, jitter = 0): number[] {
  const rnd = seeded(Math.round(base * 100) + (jitter * 7919))
  return rangeLabels[range].map((_, i) => {
    const wave = Math.sin(i / 2) * variance * 0.4
    return Math.max(0, Math.round((base + wave + (rnd() - 0.5) * variance) * 100) / 100)
  })
}

export function labelsFor(range: DateRange) {
  return rangeLabels[range]
}

// ── Currency helpers ────────────────────────────────────────────────────────────

const CURRENCY_SYMBOL: Record<string, string> = { USD: '$', EUR: '€', GBP: '£', AZN: '₼' }
const CURRENCY_RATE:   Record<string, number> = { USD: 1, EUR: 0.92, GBP: 0.79, AZN: 1.7 }

export function money(value: number, currency = 'USD'): string {
  const rate = CURRENCY_RATE[currency] ?? 1
  const sym  = CURRENCY_SYMBOL[currency] ?? '$'
  const v    = value * rate
  if (v >= 1_000_000) return `${sym}${(v / 1_000_000).toFixed(2)}M`
  if (v >= 1_000)     return `${sym}${(v / 1_000).toFixed(1)}K`
  return `${sym}${v.toFixed(0)}`
}

// ── KPI demo values (analytics that have no real source yet) ────────────────────

export interface DemoKpi {
  raw:         number          // base USD value (for currency conversion) — 0 if not money
  display?:    string          // fixed display (used when not currency-dependent)
  money?:      boolean
  suffix?:     string
  change:      string
  changeLabel: string
  trend:       'up' | 'down' | 'warning'
  spark:       number[]
}

export const demoKpis: Record<string, DemoKpi> = {
  total_payment_volume: { raw: 12_840_000, money: true, change: '+14.8%', changeLabel: 'vs prev period', trend: 'up',   spark: series('7d', 9, 3) },
  platform_revenue:     { raw: 284_300,    money: true, change: '+11.1%', changeLabel: 'estimated margin', trend: 'up', spark: series('7d', 6, 2, 3) },
  approval_rate:        { raw: 0, display: '88.9', suffix: '%', change: '+2.4%',  changeLabel: 'vs prev period', trend: 'up',      spark: series('7d', 88, 4, 1) },
  successful_payments:  { raw: 0, display: '184,920',          change: '+8.2%',  changeLabel: 'this period',    trend: 'up',      spark: series('7d', 26, 6, 2) },
  failed_payments:      { raw: 0, display: '23,040',           change: '+3.1%',  changeLabel: 'this period',    trend: 'down',    spark: series('7d', 4, 2, 4) },
  avg_transaction_value:{ raw: 69.4,      money: true, change: '-1.2%',  changeLabel: 'vs prev period', trend: 'down', spark: series('7d', 70, 8, 5) },
  failed_payment_spike: { raw: 0, display: '2', suffix: ' alerts', change: 'last 60 min', changeLabel: 'unusual failure rate', trend: 'warning', spark: series('24h', 3, 4, 9) },
  pending_payments:     { raw: 0, display: '4,180', change: '+5.7%', changeLabel: 'awaiting result', trend: 'warning', spark: series('7d', 4, 2, 6) },
}

// ── Charts ──────────────────────────────────────────────────────────────────────

export interface DonutSegment { label: string; value: number; color: string }

export function paymentVolumeOverTime(range: DateRange, currency: string, jitter = 0) {
  const rate = CURRENCY_RATE[currency] ?? 1
  return {
    labels: labelsFor(range),
    series: [
      { label: 'Volume', color: '#60a5fa', data: series(range, 9, 3, jitter).map(v => Math.round(v * 100 * rate) / 100) },
      { label: 'Cost',   color: '#f87171', data: series(range, 3, 1, jitter + 1).map(v => Math.round(v * 100 * rate) / 100) },
    ],
    unit: 'M' as const,
    currency,
  }
}

export function approvalRateTrend(range: DateRange, jitter = 0) {
  return {
    labels: labelsFor(range),
    series: [{ label: 'Approval %', color: '#4ade80', data: series(range, 88, 5, jitter).map(v => Math.min(99, Math.max(70, Math.round(v)))) }],
    unit: '%' as const,
  }
}

export function revenueMarginTrend(range: DateRange, currency: string, jitter = 0) {
  const rate = CURRENCY_RATE[currency] ?? 1
  return {
    labels: labelsFor(range),
    series: [{ label: 'Margin', color: '#a78bfa', data: series(range, 240, 80, jitter).map(v => Math.round(v * rate)) }],
    unit: 'K' as const,
    currency,
  }
}

export function successfulVsFailed(range: DateRange, jitter = 0) {
  return {
    labels: labelsFor(range),
    series: [
      { label: 'Successful', color: '#4ade80', data: series(range, 26, 6, jitter).map(v => Math.round(v * 1000)) },
      { label: 'Failed',     color: '#f87171', data: series(range, 4, 2, jitter + 2).map(v => Math.round(v * 1000)) },
    ],
  }
}

export const paymentMethodDistribution = [
  { label: 'Cards',         value: 64, color: '#60a5fa' },
  { label: 'Bank Transfer', value: 18, color: '#4ade80' },
  { label: 'Wallets',       value: 11, color: '#a78bfa' },
  { label: 'BNPL',          value: 5,  color: '#fbbf24' },
  { label: 'Crypto',        value: 2,  color: '#2dd4bf' },
]

export const countryDistribution = [
  { label: 'United States', value: 38, color: '#60a5fa' },
  { label: 'Germany',       value: 17, color: '#4ade80' },
  { label: 'United Kingdom',value: 14, color: '#a78bfa' },
  { label: 'Azerbaijan',    value: 12, color: '#fbbf24' },
  { label: 'Other',         value: 19, color: '#64748b' },
]

export const providerTrafficDistribution = [
  { label: 'Stripe',       value: 41, color: '#635bff' },
  { label: 'Adyen',        value: 27, color: '#0abf53' },
  { label: 'Checkout.com', value: 18, color: '#6c5ce7' },
  { label: 'PayPal',       value: 14, color: '#f59e0b' },
]

export const riskSummary = [
  { label: 'Low',      value: 71, color: '#4ade80' },
  { label: 'Medium',   value: 21, color: '#fbbf24' },
  { label: 'High',     value: 6,  color: '#f87171' },
  { label: 'Critical', value: 2,  color: '#ef4444' },
]

export const failedTransactionReasons = [
  { label: 'Insufficient funds', value: 41, color: '#f87171' },
  { label: 'Do not honor',       value: 23, color: '#fb923c' },
  { label: '3DS failed',         value: 16, color: '#fbbf24' },
  { label: 'Expired card',       value: 11, color: '#a78bfa' },
  { label: 'Fraud suspected',    value: 9,  color: '#ef4444' },
]

export const providerApprovalRanking = [
  { label: 'Stripe',       value: 96.4, color: '#4ade80' },
  { label: 'Adyen',        value: 95.7, color: '#4ade80' },
  { label: 'Checkout.com', value: 93.8, color: '#fbbf24' },
  { label: 'PayPal',       value: 91.2, color: '#fbbf24' },
  { label: 'Worldpay',     value: 88.1, color: '#f87171' },
]

// ── Tables ────────────────────────────────────────────────────────────────────

const MERCHANTS = ['NorthCart', 'EduFlow', 'QuickTickets', 'FoodRunner', 'TravelHub', 'GameVault', 'MediPlus', 'StreamBox']
const SHOPS     = ['Main Store', 'EU Store', 'Mobile App', 'Marketplace', 'B2B Portal']
const PROVIDERS = ['Stripe', 'Adyen', 'Checkout.com', 'PayPal', 'Worldpay']
const STATUSES  = [['SUCCESS', 'success'], ['FAILED', 'danger'], ['PENDING', 'warn'], ['REFUNDED', 'neutral']] as const

export function latestTransactions(limit = 8, currency = 'USD', jitter = 0) {
  const rnd = seeded(101 + jitter)
  return Array.from({ length: limit }, (_, i) => {
    const st = STATUSES[Math.floor(rnd() * (i < 6 ? 1.6 : STATUSES.length))] ?? STATUSES[0]
    return {
      id:       `tx_${(983420 - i * 37)}`,
      merchant: MERCHANTS[Math.floor(rnd() * MERCHANTS.length)],
      shop:     SHOPS[Math.floor(rnd() * SHOPS.length)],
      amount:   money(Math.round(20 + rnd() * 880), currency),
      provider: PROVIDERS[Math.floor(rnd() * PROVIDERS.length)],
      status:   st[0],
      tone:     st[1],
      time:     `${Math.floor(rnd() * 59) + 1}m ago`,
    }
  })
}

export function providerHealth(jitter = 0) {
  const rnd = seeded(202 + jitter)
  return PROVIDERS.map((name, i) => {
    const approval = Math.round((97 - i * 1.8 - rnd() * 2) * 10) / 10
    return {
      provider:  name,
      terminals: 2 + Math.floor(rnd() * 4),
      approval,
      failure:   Math.round((100 - approval) * 10) / 10,
      latency:   `${Math.round(180 + rnd() * 420)}ms`,
      volume:    money(Math.round(200_000 + rnd() * 700_000)),
      tone:      approval >= 95 ? 'success' : approval >= 92 ? 'warn' : 'danger',
      health:    approval >= 95 ? 'Healthy' : approval >= 92 ? 'Degraded' : 'At risk',
    }
  })
}

export function slowestProviders(jitter = 0) {
  return providerHealth(jitter)
    .map(p => ({ provider: p.provider, latency: p.latency, ms: parseInt(p.latency), tone: p.tone, health: p.health }))
    .sort((a, b) => b.ms - a.ms)
}

export function providerErrors(jitter = 0) {
  const rnd = seeded(303 + jitter)
  const errs = ['TIMEOUT', 'DECLINED', '3DS_FAIL', 'GATEWAY_ERROR', 'INVALID_CARD']
  return PROVIDERS.slice(0, 4).map(p => ({
    provider: p,
    topError: errs[Math.floor(rnd() * errs.length)],
    count:    Math.round(4 + rnd() * 60),
    tone:     'danger',
  }))
}

export function riskAlerts() {
  return [
    { severity: 'HIGH',     title: 'Unusual failure spike',        entity: 'Provider · Worldpay', reason: 'Failure rate 18% in last hour (avg 6%)' },
    { severity: 'HIGH',     title: 'Velocity breach',              entity: 'Merchant · FoodRunner', reason: '212 attempts from a single card in 5 min' },
    { severity: 'MEDIUM',   title: 'Cross-border mismatch',        entity: 'Shop · Marketplace',   reason: 'Billing country ≠ IP country on 9% of orders' },
    { severity: 'MEDIUM',   title: 'Elevated chargeback ratio',    entity: 'Merchant · GameVault', reason: 'CB ratio 1.4% — above 1% threshold' },
    { severity: 'LOW',      title: 'New high-risk MCC active',     entity: 'Merchant · StreamBox', reason: 'MCC 7995 enabled without manual review' },
  ]
}

export function connectorFilterIssues() {
  return [
    { severity: 'MEDIUM', title: 'Overlapping currency filters', entity: 'Connector · EU-Cards',  reason: 'Two active connectors match EUR with equal priority' },
    { severity: 'LOW',    title: 'Amount filter gap',            entity: 'Connector · US-Cards',  reason: 'No connector covers amounts above $5,000' },
  ]
}

export function countryRestrictionSummary() {
  return [
    { country: 'Russia',       state: 'Blocked',    tone: 'danger',  reason: 'Sanctions' },
    { country: 'Iran',         state: 'Blocked',    tone: 'danger',  reason: 'Sanctions' },
    { country: 'Nigeria',      state: 'Restricted', tone: 'warn',    reason: 'High fraud rate' },
    { country: 'Brazil',       state: 'Review',     tone: 'warn',    reason: 'Manual review for >$1k' },
  ]
}

export function suspiciousActivity() {
  return [
    { actor: 'card ••4821', detail: 'Country mismatch', entity: 'NorthCart', time: '3m ago',  tone: 'danger' },
    { actor: 'ip 5.61.x.x', detail: 'Tor exit node',    entity: 'GameVault', time: '21m ago', tone: 'warn' },
    { actor: 'card ••9920', detail: 'Velocity breach',  entity: 'FoodRunner',time: '44m ago', tone: 'danger' },
  ]
}

export function providerFailureRate(jitter = 0) {
  return providerHealth(jitter)
    .map(p => ({ label: p.provider, value: p.failure, color: p.failure <= 5 ? '#4ade80' : p.failure <= 8 ? '#fbbf24' : '#f87171' }))
    .sort((a, b) => b.value - a.value)
}

export function topMerchantsByVolume(currency = 'USD', jitter = 0) {
  const rnd = seeded(404 + jitter)
  return MERCHANTS.slice(0, 6).map((name, i) => {
    const risk = i < 3 ? 'Low' : i < 5 ? 'Medium' : 'High'
    return {
      merchant: name,
      volume:   money(Math.round((900_000 - i * 130_000) + rnd() * 60_000), currency),
      share:    `${Math.round(26 - i * 3.5)}%`,
      risk,
      tone:     risk === 'Low' ? 'success' : risk === 'Medium' ? 'warn' : 'danger',
    }
  })
}

export function shopSetupHealth(jitter = 0) {
  const rnd = seeded(505 + jitter)
  const shops = ['NorthCart · Main', 'EduFlow · EU', 'QuickTickets · App', 'FoodRunner · Web', 'TravelHub · B2B']
  return shops.map(s => {
    const score = Math.round(60 + rnd() * 40)
    return {
      shop:   s,
      score:  `${score}%`,
      issues: score >= 90 ? 'None' : score >= 75 ? '1 warning' : '2+ issues',
      tone:   score >= 90 ? 'success' : score >= 75 ? 'warn' : 'danger',
      health: score >= 90 ? 'Healthy' : score >= 75 ? 'Review' : 'At risk',
    }
  })
}

export const opsQueue = [
  { label: 'Pending merchant approvals', count: 12, max: 20, color: '#60a5fa' },
  { label: 'Risk reviews',               count: 10, max: 20, color: '#f87171' },
  { label: 'Failed webhooks',            count: 9,  max: 20, color: '#fbbf24' },
  { label: 'Refund requests',            count: 7,  max: 20, color: '#a78bfa' },
]
