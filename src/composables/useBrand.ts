/**
 * Flag image URL from flagcdn.com (reliable, free CDN)
 * Use <FlagImg :code="code" /> component for display
 */
export function flagImgUrl(code?: string): string | null {
  if (!code || code.length !== 2) return null
  return `https://flagcdn.com/w40/${code.toLowerCase()}.png`
}

/**
 * Country flag emoji (fallback for non-image contexts)
 */
export function countryFlag(code?: string): string {
  if (!code || code.length !== 2) return '🌐'
  const base = 0x1F1E6 - 65
  try {
    return String.fromCodePoint(
      code.toUpperCase().charCodeAt(0) + base,
      code.toUpperCase().charCodeAt(1) + base
    )
  } catch { return '🌐' }
}

/**
 * Country name from ISO code
 */
const COUNTRY_NAMES: Record<string, string> = {
  US: 'United States', GB: 'United Kingdom', DE: 'Germany', FR: 'France',
  TR: 'Turkey', AZ: 'Azerbaijan', RU: 'Russia', UA: 'Ukraine',
  PL: 'Poland', NL: 'Netherlands', ES: 'Spain', IT: 'Italy',
  PT: 'Portugal', CA: 'Canada', AU: 'Australia', JP: 'Japan',
  CN: 'China', IN: 'India', SG: 'Singapore', AE: 'UAE',
  BR: 'Brazil', MX: 'Mexico', ZA: 'South Africa', NG: 'Nigeria'
}
export function countryName(code?: string): string {
  return code ? (COUNTRY_NAMES[code.toUpperCase()] ?? code) : '—'
}

/**
 * Currency to flag emoji
 */
const CURRENCY_FLAGS: Record<string, string> = {
  USD: 'US', EUR: 'EU', GBP: 'GB', AZN: 'AZ',
  TRY: 'TR', RUB: 'RU', UAH: 'UA', JPY: 'JP',
  CNY: 'CN', CAD: 'CA', AUD: 'AU', CHF: 'CH',
  SGD: 'SG', AED: 'AE', BRL: 'BR', INR: 'IN'
}
export function currencyFlag(currency?: string): string {
  if (!currency) return ''
  const code = CURRENCY_FLAGS[currency.toUpperCase()]
  return code ? countryFlag(code) : ''
}

/**
 * Provider brand → logo URL via Clearbit
 * Falls back gracefully if logo not found
 */
const BRAND_DOMAINS: Record<string, string> = {
  stripe:      'stripe.com',
  paypal:      'paypal.com',
  adyen:       'adyen.com',
  braintree:   'braintree.com',
  square:      'squareup.com',
  worldpay:    'worldpay.com',
  klarna:      'klarna.com',
  revolut:     'revolut.com',
  wise:        'wise.com',
  checkout:    'checkout.com',
  rapyd:       'rapyd.com',
  nuvei:       'nuvei.com',
  payoneer:    'payoneer.com',
  paysafe:     'paysafe.com',
  briqpay:     'briqpay.com',
  payu:        'payu.com',
  paytm:       'paytm.com',
  razorpay:    'razorpay.com',
  flutterwave: 'flutterwave.com',
  paystack:    'paystack.com',
  mollie:      'mollie.com',
  mangopay:    'mangopay.com',
  trustly:     'trustly.com',
  bancontact:  'bancontact.com',
  sofort:      'sofort.com',
  giropay:     'giropay.de',
}

export function providerLogoUrl(brandName?: string): string | null {
  if (!brandName) return null
  const key = brandName.toLowerCase().replace(/[^a-z]/g, '')
  const domain = BRAND_DOMAINS[key]
  if (!domain) return null
  return `https://logo.clearbit.com/${domain}`
}

/**
 * Deterministic color from string (for unknown providers)
 */
export function brandColor(name?: string): string {
  if (!name) return '#64748b'
  const palette = [
    '#6366f1','#3b82f6','#0ea5e9','#06b6d4','#10b981',
    '#84cc16','#eab308','#f97316','#ef4444','#ec4899','#8b5cf6','#14b8a6'
  ]
  let hash = 0
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash)
  return palette[Math.abs(hash) % palette.length]
}

export function brandInitials(name?: string): string {
  if (!name) return '?'
  const words = name.trim().split(/\s+/)
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase()
  return name.substring(0, 2).toUpperCase()
}
