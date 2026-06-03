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
  expiresIn?: number   // 3600s — no refresh token in v1
}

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

export interface MerchantResponse {
  id: string; businessEntityId: string; name: string
  registrationFlow?: RegistrationFlow; registryName?: string; registrationDate?: string
  country?: string; registeredAddress?: string; businessEmail?: string
  contactEmail?: string; contactPhone?: string; baseCurrency?: string
  status: BusinessEntityStatus; websiteUrl?: string; mcc?: string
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
  id: string; providerId: string; providerName: string; name: string
  description?: string; credentials?: Record<string, unknown>
  status: PspTerminalStatus; createdAt: string; updatedAt: string
}

export interface CreateTerminalRequest {
  providerId: string; name: string; description?: string; credentials: Record<string, unknown>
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

// ── Payments ──────────────────────────────────────────────────────────────────

export type PaymentStatus =
  | 'CREATED' | 'PENDING' | 'IN_PROGRESS' | 'AUTHORIZED'
  | 'SUCCEEDED' | 'FAILED' | 'DECLINED' | 'CANCELLED' | 'EXPIRED'
  | 'REFUNDED' | 'PARTIALLY_REFUNDED'

export type AttemptStatus = 'PENDING' | 'PROCESSING' | 'SUCCEEDED' | 'FAILED' | 'DECLINED' | 'TIMEOUT' | 'ERROR'
export type RiskDecision = 'ALLOW' | 'REVIEW' | 'REQUIRE_3DS' | 'BLOCK'

export interface PaymentResponse {
  id: string; merchantOrderId: string; shopId: string; shopName?: string
  amount: number; currency: string; status: PaymentStatus; type: string
  paymentMethod?: string; description?: string; returnUrl?: string
  selectedConnectorId?: string; selectedTerminalId?: string
  routingGroup?: string; riskDecision?: RiskDecision
  customerIp?: string; customerCountry?: string
  createdAt: string; updatedAt: string
}

export interface PaymentAttemptResponse {
  id: string; paymentId: string; connectorId?: string; terminalId?: string
  providerCode?: string; attemptNumber: number; status: AttemptStatus
  providerPaymentRef?: string; providerStatus?: string
  errorCode?: string; errorMessage?: string
  startedAt?: string; endedAt?: string; createdAt: string
}

export interface PaymentEventResponse {
  id: string; paymentId: string; eventType: string
  oldStatus?: PaymentStatus; newStatus?: PaymentStatus; actor: string; createdAt: string
}

export interface PaymentFeeResponse {
  id: string; referenceId: string; feeType: string
  grossAmount: number; feeAmount: number; netAmount: number
  feePercent?: number; currency: string; createdAt: string
}

// ── Refunds ───────────────────────────────────────────────────────────────────

export type RefundStatus = 'CREATED' | 'PENDING' | 'SUCCEEDED' | 'FAILED'

export interface RefundResponse {
  refundId: string; paymentId: string; amount: number; currency: string
  status: RefundStatus; reason?: string; createdAt: string
}

// ── Withdrawals ───────────────────────────────────────────────────────────────

export type WithdrawalStatus = 'CREATED' | 'PENDING' | 'IN_PROGRESS' | 'SUCCEEDED' | 'FAILED'

export interface WithdrawalResponse {
  withdrawalId: string; merchantWithdrawalId: string; amount: number; currency: string
  status: WithdrawalStatus; description?: string; createdAt: string
}

// ── Settlements ───────────────────────────────────────────────────────────────

export type SettlementStatus = 'DRAFT' | 'CONFIRMED' | 'PAID' | 'CANCELLED'

export interface SettlementResponse {
  id: string; shopId: string; currency: string; status: SettlementStatus
  periodFrom: string; periodTo: string
  totalGrossAmount: number; totalFees: number; totalRefunds: number; netAmount: number
  paymentCount: number; notes?: string; confirmedAt?: string; paidAt?: string; createdAt: string
}

// ── Reconciliation ────────────────────────────────────────────────────────────

export type ReconciliationImportStatus = 'UPLOADED' | 'PROCESSING' | 'COMPLETED' | 'FAILED'
export type MatchStatus = 'MATCHED' | 'AMOUNT_MISMATCH' | 'STATUS_MISMATCH' | 'MISSING_INTERNAL' | 'MISSING_PROVIDER'
export type ReviewStatus = 'PENDING' | 'REVIEWED' | 'IGNORED'

export interface ReconciliationImportResponse {
  id: string; providerCode: string; fileName: string; status: ReconciliationImportStatus
  periodFrom?: string; periodTo?: string
  totalRecords: number; matchedCount: number; mismatchCount: number
  missingInternalCount: number; missingProviderCount: number
  errorMessage?: string; createdAt: string; completedAt?: string
}

export interface ReconciliationItemResponse {
  id: string; providerRef?: string; providerAmount?: number
  providerCurrency?: string; providerStatus?: string
  internalPaymentId?: string; internalAmount?: number; internalStatus?: string
  matchStatus: MatchStatus; reviewStatus: ReviewStatus; notes?: string; createdAt: string
}

// ── Risk ──────────────────────────────────────────────────────────────────────

export interface BlockedEmail { id: string; email: string; shopId?: string; reason?: string; createdAt: string }
export interface BlockedCountry { id: string; countryCode: string; reason?: string; createdAt: string }
export interface VelocityLimit {
  id: string; shopId?: string; dimension: 'EMAIL' | 'IP'
  maxAttempts: number; windowMinutes: number; riskDecision: RiskDecision
  isActive: boolean; createdAt: string
}

// ── Disputes ──────────────────────────────────────────────────────────────────

export type DisputeStatus = 'OPEN' | 'EVIDENCE_REQUIRED' | 'UNDER_REVIEW' | 'WON' | 'LOST' | 'CLOSED'

export interface DisputeResponse {
  id: string; paymentId: string; shopId: string; providerCode?: string
  providerDisputeRef?: string; status: DisputeStatus; reason?: string
  amount: number; currency: string; dueDate?: string; notes?: string
  createdAt: string; updatedAt: string
}

// ── Notifications ─────────────────────────────────────────────────────────────

export type NotificationType = 'PROVIDER_DOWN' | 'HIGH_DECLINE_RATE' | 'WEBHOOK_DEAD_LETTER' | 'SETTLEMENT_COMPLETED' | 'RECONCILIATION_MISMATCH'
export type NotificationSeverity = 'INFO' | 'WARNING' | 'CRITICAL'

export interface NotificationResponse {
  id: string; type: NotificationType; severity: NotificationSeverity
  title: string; body?: string; read: boolean; referenceId?: string
  referenceType?: string; createdAt: string
}

// ── Dashboard Metrics ─────────────────────────────────────────────────────────

export interface DashboardMetrics {
  generatedAt: string
  todayPaymentsByStatus: Record<string, number>
  todayTotalPayments: number; todaySucceeded: number; todaySuccessRatePct: number
  totalPaymentsAllTime: number; pendingWebhooks: number; deadLetterWebhooks: number
  activeDisputes: number; openReconciliationMismatches: number; processingPayments: number
}
