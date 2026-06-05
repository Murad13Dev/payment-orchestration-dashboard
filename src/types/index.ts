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

export interface LoginRequest { email: string; password: string }
export interface VerifyTwoFaRequest { tempToken: string; otpCode: string }

export interface AuthResponse {
  requiresTwoFa: boolean
  tempToken?: string
  accessToken?: string
  tokenType?: string
  expiresIn?: number
}

export type AdminRole =
  | 'SUPER_ADMIN'
  | 'OPERATIONS_ADMIN'
  | 'FINANCE_ADMIN'
  | 'SUPPORT_ADMIN'
  | 'RISK_ADMIN'
  | 'READ_ONLY_ADMIN'

export type Permission =
  | 'MERCHANT_VIEW'   | 'MERCHANT_CREATE'   | 'MERCHANT_UPDATE'
  | 'PROVIDER_VIEW'   | 'PROVIDER_CREATE'   | 'PROVIDER_UPDATE'
  | 'PAYMENT_VIEW'    | 'PAYMENT_REFUND'    | 'PAYMENT_MANAGE'
  | 'SETTLEMENT_VIEW' | 'SETTLEMENT_CONFIRM'| 'SETTLEMENT_EXPORT'
  | 'RISK_RULE_VIEW'  | 'RISK_RULE_UPDATE'
  | 'DISPUTE_VIEW'    | 'DISPUTE_UPDATE'
  | 'REPORT_VIEW'     | 'AUDIT_VIEW'
  | 'COMPLIANCE_VIEW' | 'ADMIN_USER_MANAGE'

export interface AdminMeResponse {
  id:          string
  email:       string
  role:        AdminRole
  permissions: Permission[]
  totpEnabled: boolean
}

// ── Admin User Management (EPIC 58) ───────────────────────────────────────────

export type AdminUserStatus = 'ACTIVE' | 'DISABLED'

export interface AdminUserResponse {
  id:                  string
  email:               string
  fullName:            string
  role:                AdminRole
  status:              AdminUserStatus
  totpEnabled:         boolean
  permissions:         Permission[]
  customPermissions:   Permission[]
  lastLoginAt?:        string
  createdAt:           string
  temporaryPassword?:  string   // non-null only on create
}

export interface CreateAdminUserRequest {
  email:    string
  fullName: string
  role:     AdminRole
}

export interface UpdateAdminRoleRequest { role: AdminRole }
export interface ResetPasswordRequest   { newPassword: string }

// ── Business Entity (unified) ─────────────────────────────────────────────────

export type EntityType = 'MERCHANT' | 'PROVIDER'
export type RegistrationFlow = 'INDIVIDUAL' | 'CORPORATE' | 'SOLE_PROPRIETOR' | 'PARTNERSHIP'
export type BusinessEntityStatus = 'ACTIVE' | 'INACTIVE' | 'DISABLED'

export interface BusinessEntityResponse {
  id: string
  entityType: EntityType
  merchantId?: string
  providerId?: string
  name: string
  registrationFlow?: RegistrationFlow
  registryName?: string
  registrationDate?: string
  country?: string
  registeredAddress?: string
  businessEmail?: string
  contactEmail?: string
  contactPhone?: string
  baseCurrency?: string
  status: BusinessEntityStatus
  // Merchant-specific
  websiteUrl?: string
  mcc?: string
  // Provider-specific
  providerType?: ProviderType
  providerBrand?: string
  createdAt: string
  updatedAt: string
}

export interface CreateBusinessEntityRequest {
  entityType: EntityType
  name: string
  registrationFlow: RegistrationFlow
  registryName: string
  registrationDate?: string
  country?: string
  registeredAddress?: string
  businessEmail?: string
  contactEmail?: string
  contactPhone?: string
  baseCurrency?: string
  // Merchant-specific
  websiteUrl?: string
  mcc?: string
  // Provider-specific
  providerType?: ProviderType
  providerBrand?: string
}

export interface UpdateBusinessEntityRequest {
  name: string
  registrationFlow?: RegistrationFlow
  registryName?: string
  registrationDate?: string
  country?: string
  registeredAddress?: string
  businessEmail?: string
  contactEmail?: string
  contactPhone?: string
  baseCurrency?: string
  websiteUrl?: string
  mcc?: string
  providerType?: ProviderType
  providerBrand?: string
}

// ── Merchant (kept for backward compat with shop FK display) ──────────────────

export type MerchantOnboardingStatus =
  | 'DRAFT' | 'CONFIGURED' | 'TESTING' | 'READY_FOR_PRODUCTION' | 'LIVE' | 'SUSPENDED'

export interface MerchantResponse {
  id: string; businessEntityId: string; name: string
  registrationFlow?: RegistrationFlow; registryName?: string; registrationDate?: string
  country?: string; registeredAddress?: string; businessEmail?: string
  contactEmail?: string; contactPhone?: string; baseCurrency?: string
  status: BusinessEntityStatus; websiteUrl?: string; mcc?: string
  // EPIC 68 onboarding fields
  onboardingStatus?:       MerchantOnboardingStatus
  technicalContactName?:   string
  technicalContactEmail?:  string
  technicalContactPhone?:  string
  webhookValidatedAt?:     string
  goLiveAt?:               string
  createdAt: string; updatedAt: string
}

export interface CreateMerchantRequest {
  name: string; registrationFlow: RegistrationFlow; registryName: string
  registrationDate?: string; country?: string; registeredAddress?: string
  businessEmail?: string; contactEmail?: string; contactPhone?: string
  baseCurrency?: string; websiteUrl?: string; mcc?: string
}

// ── Provider ──────────────────────────────────────────────────────────────────

export type ProviderType = 'BANK' | 'PSP' | 'AGGREGATOR' | 'WALLET'

export interface ProviderResponse {
  id: string; businessEntityId: string; name: string
  registrationFlow?: RegistrationFlow; registryName?: string; registrationDate?: string
  country?: string; registeredAddress?: string; businessEmail?: string
  contactEmail?: string; contactPhone?: string; baseCurrency?: string
  status: BusinessEntityStatus; providerType: ProviderType; providerBrand?: string
  createdAt: string; updatedAt: string
}

export interface CreateProviderRequest {
  name: string; registrationFlow: RegistrationFlow; registryName: string
  registrationDate?: string; country?: string; registeredAddress?: string
  businessEmail?: string; contactEmail?: string; contactPhone?: string
  baseCurrency?: string; providerType: ProviderType; providerBrand?: string
}

// ── PSP Terminal ──────────────────────────────────────────────────────────────

export type PspTerminalStatus = 'ACTIVE' | 'DISABLED'

export interface TerminalResponse {
  id: string; providerId: string; providerName: string
  providerBrand: string; name: string
  credentials?: Record<string, unknown>
  status: PspTerminalStatus; createdAt: string; updatedAt: string
}

export interface CreateTerminalRequest {
  providerId: string; providerBrand: string; name: string
  status: PspTerminalStatus; credentials?: Record<string, unknown>
}

// ── Shop ──────────────────────────────────────────────────────────────────────

export type ShopStatus = 'ACTIVE' | 'INACTIVE'

export interface ShopResponse {
  id: string; merchantId: string; merchantName: string; name: string
  displayName?: string; url?: string; addressCountry?: string
  returnUrl?: string; webhookUrl?: string; status: ShopStatus
  signingKeyMasked: string; signingKeyPlaintext?: string
  createdAt: string; updatedAt: string
}

export interface CreateShopRequest {
  merchantId: string; name: string; displayName?: string; url?: string
  addressCountry?: string; returnUrl?: string; webhookUrl?: string
}

export interface UpdateShopRequest {
  name: string; displayName?: string; url?: string
  addressCountry?: string; returnUrl?: string; webhookUrl?: string
}

export interface ProcessingSettingsResponse {
  id: string; shopId: string
  acceptCardData: boolean; terminalViaApi: boolean; terminalAmountViaApi: boolean
  createdAt: string; updatedAt: string
}

export interface CheckoutSettingsResponse {
  id: string; shopId: string
  exitIframe: boolean; backToShopButton: boolean; cancelButton: boolean
  showLogo: boolean; showShopInfo: boolean; showDeclineReason: boolean
  showCreationDate: boolean; skipCheckoutPage: boolean
  customerCards: boolean; customerProfile: boolean; useJwt: boolean
  preFillCheckoutFields: boolean; checkoutTimeoutMinutes: number
  inProgressTimeoutSec: number; cascadingConfirmationTimeoutSec: number
  resultPageRedirectTimeoutSec: number; checkoutUrl?: string; checkoutThemeCode?: string
  createdAt: string; updatedAt: string
}

// ── Connector ─────────────────────────────────────────────────────────────────

export type ConnectorStatus = 'ACTIVE' | 'DISABLED'
export type ConnectorFilterType =
  | 'CURRENCY' | 'PAYMENT_METHOD' | 'PAYMENT_TYPE' | 'CARD_TYPE' | 'COUNTRY'
  | 'AMOUNT_MIN' | 'AMOUNT_MAX' | 'IP_VERSION' | 'IP_COUNTRY'
  | 'EMAIL_WHITELIST' | 'EMAIL_BLACKLIST' | 'ROUTING_GROUP'

export interface ConnectorFilterResponse {
  id: string; filterType: ConnectorFilterType; filterValue: string
}

export interface ConnectorResponse {
  id: string; shopId: string; shopName: string
  pspTerminalId: string; pspTerminalName: string; providerName: string
  name: string; paymentMethod?: string; terminalCurrency?: string
  priority: number; weight: number
  dpMinCommission?: number; dpCommissionPercent?: number
  wdMinCommission?: number; wdCommissionPercent?: number
  status: ConnectorStatus; filters?: ConnectorFilterResponse[]
  createdAt: string; updatedAt: string
}

export interface CreateConnectorRequest {
  shopId: string; pspTerminalId: string; name: string
  paymentMethod?: string; terminalCurrency?: string
  priority: number; weight: number
  dpMinCommission?: number; dpCommissionPercent?: number
  wdMinCommission?: number; wdCommissionPercent?: number
}

// ── Checkout Option ───────────────────────────────────────────────────────────

export type CheckoutOptionStatus = 'ENABLED' | 'DISABLED'
export type PaymentMethod = 'CARD' | 'BANK_TRANSFER' | 'WALLET' | 'BNPL' | 'CRYPTO'
export type PaymentType = 'DEPOSIT' | 'WITHDRAWAL' | 'REFUND'
export type CheckoutAdditionalFieldType =
  | 'CUSTOMER_CITIZENSHIP_COUNTRY' | 'CUSTOMER_FIRST_NAME' | 'CUSTOMER_LAST_NAME'
  | 'CUSTOMER_DATE_OF_BIRTH' | 'CUSTOMER_EMAIL' | 'CUSTOMER_PHONE' | 'CUSTOMER_ACCOUNT_NUMBER'
  | 'BILLING_COUNTRY' | 'BILLING_ADDRESS_LINE_1' | 'BILLING_ADDRESS_LINE_2' | 'BILLING_CITY'
  | 'BILLING_POSTAL_CODE' | 'BILLING_STATE' | 'BILLING_STATE_CODE_CA' | 'BILLING_STATE_CODE_US'
  | 'DOCUMENT_NUMBER_BR_CPF' | 'DOCUMENT_NUMBER_MX_CURP' | 'DOCUMENT_NUMBER_VN_TIN' | 'OPTIONAL_PIN'

export interface AdditionalFieldResponse {
  id: string; fieldType: CheckoutAdditionalFieldType; required: boolean; sortOrder: number
}

export interface CheckoutOptionResponse {
  id: string; shopId: string; shopName: string; name: string; customName?: string
  paymentMethod: PaymentMethod; paymentType: PaymentType; currency?: string
  minAmount?: number; maxAmount?: number
  predefinedAmount1?: number; predefinedAmount2?: number; predefinedAmount3?: number; defaultAmount?: number
  customerCountry?: string; routingGroup?: string; footerText?: string; iconUrl?: string
  exitIframe: boolean; sortOrder: number; connectorId?: string
  status: CheckoutOptionStatus; additionalFields?: AdditionalFieldResponse[]
  createdAt: string; updatedAt: string
}

export interface CreateCheckoutOptionRequest {
  shopId: string; name: string; customName?: string
  status?: CheckoutOptionStatus
  paymentMethod: PaymentMethod; paymentType: PaymentType; currency?: string
  minAmount?: number; maxAmount?: number
  predefinedAmount1?: number; predefinedAmount2?: number; predefinedAmount3?: number; defaultAmount?: number
  customerCountry?: string; routingGroup?: string; footerText?: string; iconUrl?: string
  exitIframe?: boolean; sortOrder?: number; connectorId?: string
}

// ── API Key ───────────────────────────────────────────────────────────────────

export type ApiKeyStatus = 'ACTIVE' | 'DISABLED'

export interface ApiKeyResponse {
  id: string; shopId: string; shopName: string; name: string
  publicKey?: string           // Always visible (pk_ prefix)
  secretKeyMasked: string      // ************cdef (last 4 chars)
  secretKeyPlaintext?: string  // Only at creation
  status: ApiKeyStatus; lastUsedAt?: string; createdAt: string; updatedAt: string
}

// ── Audit Log ─────────────────────────────────────────────────────────────────

export type AuditEntityType = 'ADMIN_USER' | 'MERCHANT' | 'PROVIDER' | 'PSP_TERMINAL' | 'SHOP' | 'CONNECTOR' | 'CHECKOUT_OPTION' | 'API_KEY'
export type AuditAction = 'LOGIN' | 'LOGOUT' | 'CREATE' | 'UPDATE' | 'STATUS_CHANGED' | 'SIGNING_KEY_REGENERATED' | 'FILTERS_UPDATED' | 'ADDITIONAL_FIELDS_UPDATED'

export interface AuditLogResponse {
  id: number; actorId: string; actorEmail: string
  entityType: AuditEntityType; entityId: string; action: AuditAction
  description?: string; changes?: string; ipAddress?: string; createdAt: string
}

// ── End of epic-main types ────────────────────────────────────────────────────
