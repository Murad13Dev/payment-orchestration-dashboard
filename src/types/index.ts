// ── Shared ────────────────────────────────────────────────────────────────────

export interface ApiResponse<T> {
  success: boolean
  message?: string
  errorCode?: string
  data: T
  timestamp?: string
}

export interface PageResponse<T> {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
  last: boolean
}

// ── Auth ──────────────────────────────────────────────────────────────────────

export interface LoginRequest {
  email: string
  password: string
}

export interface VerifyTwoFaRequest {
  tempToken: string
  otpCode: string
}

export interface RefreshTokenRequest {
  refreshToken: string
}

export interface AuthResponse {
  requiresTwoFa: boolean
  tempToken?: string
  accessToken?: string
  refreshToken?: string
  tokenType?: string
  expiresIn?: number
}

// ── Business Entity ───────────────────────────────────────────────────────────

export type BusinessEntityStatus = 'ACTIVE' | 'DISABLED'

// ── Merchant ──────────────────────────────────────────────────────────────────

export interface MerchantResponse {
  id: string
  businessEntityId: string
  name: string
  registrationNo?: string
  country: string
  contactEmail: string
  contactPhone?: string
  status: BusinessEntityStatus
  websiteUrl?: string
  mcc?: string
  createdAt: string
  updatedAt: string
}

export interface CreateMerchantRequest {
  name: string
  registrationNo?: string
  country: string
  contactEmail: string
  contactPhone?: string
  websiteUrl?: string
  mcc?: string
}

// ── Provider ──────────────────────────────────────────────────────────────────

export type ProviderType = 'BANK' | 'PSP' | 'AGGREGATOR' | 'WALLET'

export interface ProviderResponse {
  id: string
  businessEntityId: string
  name: string
  registrationNo?: string
  country: string
  contactEmail: string
  contactPhone?: string
  status: BusinessEntityStatus
  providerType: ProviderType
  createdAt: string
  updatedAt: string
}

export interface CreateProviderRequest {
  name: string
  registrationNo?: string
  country: string
  contactEmail: string
  contactPhone?: string
  providerType: ProviderType
}

// ── PSP Terminal ──────────────────────────────────────────────────────────────

export type PspTerminalStatus = 'ACTIVE' | 'DISABLED'

export interface TerminalResponse {
  id: string
  providerId: string
  providerName: string
  name: string
  description?: string
  credentials?: Record<string, unknown>
  status: PspTerminalStatus
  createdAt: string
  updatedAt: string
}

export interface CreateTerminalRequest {
  providerId: string
  name: string
  description?: string
  credentials: Record<string, unknown>
}

// ── Shop ──────────────────────────────────────────────────────────────────────

export type ShopStatus = 'ACTIVE' | 'DISABLED'

export interface ShopResponse {
  id: string
  merchantId: string
  merchantName: string
  name: string
  description?: string
  url?: string
  status: ShopStatus
  signingKeyMasked: string
  signingKeyPlaintext?: string
  createdAt: string
  updatedAt: string
}

export interface CreateShopRequest {
  merchantId: string
  name: string
  description?: string
  url?: string
}

export interface UpdateShopRequest {
  name: string
  description?: string
  url?: string
}

export interface ProcessingSettingsResponse {
  id: string
  shopId: string
  defaultCurrency: string
  minAmount?: number
  maxAmount?: number
  captureMode: 'AUTO' | 'MANUAL'
  threeDsEnabled: boolean
  retryEnabled: boolean
  retryAttempts: number
  descriptor?: string
  createdAt: string
  updatedAt: string
}

export interface CheckoutSettingsResponse {
  id: string
  shopId: string
  allowedPaymentMethods: string[]
  defaultLanguage: string
  successUrl?: string
  cancelUrl?: string
  webhookUrl?: string
  logoUrl?: string
  themeColor?: string
  createdAt: string
  updatedAt: string
}

// ── Connector ─────────────────────────────────────────────────────────────────

export type ConnectorStatus = 'ACTIVE' | 'DISABLED'
export type ConnectorFilterType = 'CURRENCY' | 'PAYMENT_METHOD' | 'CARD_TYPE' | 'COUNTRY' | 'AMOUNT_MIN' | 'AMOUNT_MAX'

export interface ConnectorFilterResponse {
  id: string
  filterType: ConnectorFilterType
  filterValue: string
}

export interface ConnectorResponse {
  id: string
  shopId: string
  shopName: string
  pspTerminalId: string
  pspTerminalName: string
  providerName: string
  name: string
  priority: number
  weight: number
  status: ConnectorStatus
  filters?: ConnectorFilterResponse[]
  createdAt: string
  updatedAt: string
}

export interface CreateConnectorRequest {
  shopId: string
  pspTerminalId: string
  name: string
  priority: number
  weight: number
}

// ── Checkout Option ───────────────────────────────────────────────────────────

export type CheckoutOptionStatus = 'ACTIVE' | 'DISABLED'
export type PaymentMethod = 'CARD' | 'BANK_TRANSFER' | 'WALLET' | 'BNPL' | 'CRYPTO'
export type FieldType = 'TEXT' | 'NUMBER' | 'EMAIL' | 'PHONE' | 'SELECT' | 'CHECKBOX' | 'DATE'

export interface AdditionalFieldResponse {
  id: string
  fieldName: string
  fieldType: FieldType
  label: string
  placeholder?: string
  required: boolean
  sortOrder: number
  validationRegex?: string
}

export interface CheckoutOptionResponse {
  id: string
  shopId: string
  shopName: string
  name: string
  paymentMethod: PaymentMethod
  iconUrl?: string
  description?: string
  sortOrder: number
  status: CheckoutOptionStatus
  additionalFields?: AdditionalFieldResponse[]
  createdAt: string
  updatedAt: string
}

export interface CreateCheckoutOptionRequest {
  shopId: string
  name: string
  paymentMethod: PaymentMethod
  iconUrl?: string
  description?: string
  sortOrder?: number
}

// ── API Key ───────────────────────────────────────────────────────────────────

export type ApiKeyStatus = 'ACTIVE' | 'DISABLED'

export interface ApiKeyResponse {
  id: string
  shopId: string
  shopName: string
  name: string
  keyMasked: string
  secretKeyPlaintext?: string
  status: ApiKeyStatus
  lastUsedAt?: string
  createdAt: string
  updatedAt: string
}

// ── Audit Log ─────────────────────────────────────────────────────────────────

export type AuditEntityType = 'ADMIN_USER' | 'MERCHANT' | 'PROVIDER' | 'PSP_TERMINAL' | 'SHOP' | 'CONNECTOR' | 'CHECKOUT_OPTION' | 'API_KEY'
export type AuditAction = 'LOGIN' | 'LOGOUT' | 'CREATE' | 'UPDATE' | 'STATUS_CHANGED' | 'SIGNING_KEY_REGENERATED' | 'FILTERS_UPDATED' | 'ADDITIONAL_FIELDS_UPDATED'

export interface AuditLogResponse {
  id: number
  actorId: string
  actorEmail: string
  entityType: AuditEntityType
  entityId: string
  action: AuditAction
  description?: string
  changes?: string
  ipAddress?: string
  createdAt: string
}
