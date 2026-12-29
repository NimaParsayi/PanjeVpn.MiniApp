export type Tone = 'success' | 'primary' | 'danger'

export interface Me {
  telegramId: number
  username?: string
  displayName: string
  wallet: number // Toman
  isAdmin: boolean
  isReseller: boolean
  resellerTitle?: string
  /** Product name chosen by the operator (admin settings). */
  brandName: string
  /** Telegram custom-emoji id shown as the product's icon. */
  brandEmojiId: string
  /** Card-to-card payments (TonPays) are set up by the operator. */
  cardPayments: boolean
  /** Rial payments (TetraPay: online + card-to-card) are set up by the operator. */
  tetraPayPayments?: boolean
  /** A card payment that was started but isn't settled yet (shown app-wide with a quick "I've paid" button). */
  pendingDeposit?: { transactionId: string; priceToman: number; createdAt: string; expiresAt: string } | null
  telegramPremiumEnabled?: boolean
  telegramStarsEnabled?: boolean
  minDeposits?: { ton: number; stars: number; card: number; tetraPay: number; manualCard?: number }
  isOwner?: boolean
  supportUsername?: string | null
  manualCardPayments?: boolean
  forceJoin?: ForceJoinChannel[] | null
}

export interface ForceJoinChannel {
  channel: string
  title: string | null
  url: string | null
  displayTitle: string
}

export interface Plan {
  id: string
  name: string
  icon: string // icon key
  tone: Tone
  description: string
  pricePerGb: number // Toman
  days: number[]
  dayMultiplier: number // price × multiplier^daysIndex
  minSize: number // 0 ⇒ unlimited plan
  maxSize: number // -1 ⇒ no upper bound
  sizeMultiplication: number // -1 ⇒ step by 1, otherwise ×N
  resellersOnly: boolean
  /** Telegram custom-emoji id stored on the plan (the same icon the bot shows). */
  emojiId?: string | null
  /** Free trial for this plan: one per plan, only for people who never bought it. */
  trial?: PlanTrial | null
}
export interface PlanTrial { status: 'available' | 'claimed' | 'purchased'; gb: number; days: number }

export interface UserService {
  id: string
  name: string
  planId: string
  planName: string
  icon: string
  tone: Tone
  usedGb: number
  totalGb: number // 0 ⇒ unlimited
  expireAt: string // ISO
  lastOnlineAt: string | null
  subscriptionUrl: string
  priceAtTime: number
  createdAt: string
  /** The panel could not be reached, so usage/expiry are unknown. */
  unavailable?: boolean
  emojiId?: string | null
  status?: string
}

export interface CreateServiceInput { planId: string; size: number; daysIndex: number; name: string; promoCode?: string | null }
export interface ExtendServiceInput { serviceId: string; size: number; daysIndex: number; promoCode?: string | null }

export interface TonDeposit {
  transactionId: string
  priceToman: number
  priceTon: number
  walletAddress: string
  memo: string
  expiresAt: string
}
export interface CardDeposit { transactionId: string; priceToman: number; payToman: number; payUrl: string; telegramUrl: string | null }
export interface ManualCardDeposit { transactionId: string; priceToman: number; payToman?: number | null; cardNumber: string; cardHolder: string; cardBank: string | null; expiresAt: string }
export interface ManualCardPending { transactionId: string; priceToman: number; reference: string | null; createdAt: string; buyerTelegramId: number; buyerUsername: string | null }
export interface DepositCheck { paid: boolean; status: 'paid' | 'pending' | 'processing' | 'action' | 'failed'; note: string | null }
export interface StarsDeposit { transactionId: string; invoiceLink: string; priceToman: number; priceStars: number }
export interface Gift { id: string; amount: number; link: string }
export interface BulkResult { total: number; success: number; failed: number }

export interface PromoPreview {
  slug: string
  discountType: 'percent' | 'fixed'
  value: number
  originalAmount: number
  discountToman: number
  finalAmount: number
}

export interface AdminPromo {
  id: string
  slug: string
  discountType: 'percent' | 'fixed'
  value: number
  maxDiscountToman: number | null
  minOrderToman: number | null
  scope: 'all' | 'purchase' | 'deposit'
  maxUses: number | null
  usedCount: number
  expiresAt: string | null
  isActive: boolean
  note: string | null
  createdAt: string
}

export interface AdminPromoInput {
  slug: string
  discountType: 'percent' | 'fixed'
  value: number
  maxDiscountToman: number | null
  minOrderToman: number | null
  scope: 'all' | 'purchase' | 'deposit'
  maxUses: number | null
  expiresAt: string | null
  isActive?: boolean
  note?: string | null
}

export interface Api {
  getMe(): Promise<Me>
  getPlans(): Promise<Plan[]>
  getServices(): Promise<UserService[]>
  getService(id: string): Promise<UserService>
  createService(input: CreateServiceInput): Promise<UserService>
  extendService(input: ExtendServiceInput): Promise<UserService>
  claimTrial(planId: string): Promise<UserService>
  startTonDeposit(priceToman: number, promoCode?: string | null): Promise<TonDeposit>
  /** True once the deposit has been credited to the wallet (TON: checks the chain; Stars: waits for the bot webhook). */
  checkDeposit(transactionId: string): Promise<DepositCheck>
  cancelDeposit(transactionId: string): Promise<void>
  startCardDeposit(priceToman: number, promoCode?: string | null): Promise<CardDeposit>
  startTetraPayDeposit(priceToman: number, promoCode?: string | null): Promise<CardDeposit>
  startManualCardDeposit(priceToman: number, promoCode?: string | null): Promise<ManualCardDeposit>
  submitManualCardReceipt(transactionId: string, receipt: File): Promise<void>
  startStarsDeposit(priceToman: number, promoCode?: string | null): Promise<StarsDeposit>
  previewPromo(code: string, target: 'purchase' | 'deposit', amountToman: number): Promise<PromoPreview>
  createGift(amount: number): Promise<Gift>
  sendBulkMessage(text: string): Promise<BulkResult>
  /** Raw .tgs bytes (gzipped Lottie) of a Telegram custom emoji, or null when unavailable. */
  getEmoji(id: string): Promise<ArrayBuffer | null>
  /** The bot's profile photo (BotFather /setuserpic), or null when none is set. */
  getLogo(): Promise<Blob | null>
  getHistory(filter: 'all' | 'in' | 'out', page: number): Promise<HistoryPage>
  // Admin
  getAdminStats(): Promise<AdminStats>
  lookupUser(q: string): Promise<AdminUser>
  /** Live search: partial @username or the start of a Telegram id. */
  searchUsers(q: string): Promise<AdminUser[]>
  adminCharge(input: AdminChargeInput): Promise<AdminUser>
  getAdminServices(page: number, q: string): Promise<AdminServicesPage>
  getAdminService(id: string): Promise<AdminServiceDetail>
  toggleAdminService(id: string, enabled: boolean): Promise<AdminServiceDetail>
  deleteAdminService(id: string): Promise<void>
  getAdminPlans(): Promise<AdminPlan[]>
  saveAdminPlan(id: string | null, input: AdminPlanInput): Promise<AdminPlan>
  deleteAdminPlan(id: string): Promise<void>
  getAdmins(): Promise<AdminInfo[]>
  addAdmin(telegramId: number): Promise<AdminInfo[]>
  removeAdmin(telegramId: number): Promise<AdminInfo[]>
  getResellers(): Promise<ResellerInfo[]>
  saveReseller(telegramId: number, title: string): Promise<ResellerInfo[]>
  removeReseller(telegramId: number): Promise<ResellerInfo[]>
  getBackups(): Promise<Backups>
  createBackup(): Promise<Backups>
  /** Sends the file to the admin's own Telegram chat. */
  sendBackup(name: string): Promise<{ sent: boolean; reason: string | null }>
  getAdminSettings(): Promise<AdminSetting[]>
  /** An empty value clears the setting. */
  setAdminSetting(key: string, value: string): Promise<void>
  // Telegram Premium & Stars Store
  getPremiumCatalog(): Promise<PremiumCatalog>
  getStarsCatalog(): Promise<StarsCatalog>
  getTelegramOrders(): Promise<TelegramOrder[]>
  createTelegramOrder(input: CreateTelegramOrderInput): Promise<TelegramOrder>
  getAdminTelegramStore(): Promise<AdminTelegramStore>
  toggleAdminTelegramStore(product: 'premium' | 'stars'): Promise<{ enabled: boolean }>
  getAdminTelegramOrders(pendingOnly: boolean, page: number): Promise<TelegramOrdersPage>
  completeTelegramOrder(id: string): Promise<TelegramOrder>
  rejectTelegramOrder(id: string): Promise<TelegramOrder>
  getAdminManualCards(): Promise<ManualCardPending[]>
  getManualCardReceipt(id: string): Promise<Blob | null>
  approveManualCard(id: string): Promise<void>
  rejectManualCard(id: string): Promise<void>
  getAdminPromos(): Promise<AdminPromo[]>
  saveAdminPromo(id: string | null, input: AdminPromoInput): Promise<AdminPromo>
  toggleAdminPromo(id: string): Promise<AdminPromo>
  deleteAdminPromo(id: string): Promise<void>
  getAdminForceJoin(): Promise<ForceJoinChannel[]>
  addAdminForceJoin(input: { channel: string; title?: string | null; url?: string | null }): Promise<ForceJoinChannel[]>
  removeAdminForceJoin(channel: string): Promise<ForceJoinChannel[]>
}

/** Owners are defined in the server config: always admins, can't be removed from the app. */
export interface AdminInfo { telegramId: number; username: string | null; isOwner: boolean; isMe: boolean }
export interface ResellerInfo { telegramId: number; username: string | null; title: string; wallet: number; services: number }

export interface BackupFile { name: string; size: number; createdAt: string; kind: 'auto' | 'manual' | 'pre-restore' }
export interface Backups { items: BackupFile[]; intervalHours: number; keep: number; sendToTelegram: boolean }

export interface AdminSetting {
  key: string
  title: string
  group: string
  secret: boolean
  hint: string | null
  isSet: boolean
  /** Secrets are masked (••••1234); the real value never leaves the server. */
  preview: string
}

export type PanelKind = 'pasarguard' | 'sanaei'
export type PlanColor = 'Primary' | 'Success' | 'Danger'
export interface AdminPlanInput {
  name: string
  description: string // Telegram HTML allowed
  emojiId: string | null
  color: PlanColor
  inboundIds: number[] // Pasarguard group ids / Sanaei inbound ids (one or more)
  panel: PanelKind
  pricePerGb: number
  days: number[]
  dayMultiplier: number
  minSize: number // 0 ⇒ unlimited plan
  maxSize: number // -1 ⇒ no upper bound
  sizeMultiplication: number // -1 ⇒ step by 1, otherwise ×N
  resellersOnly: boolean
}
export interface AdminPlan extends AdminPlanInput { id: string; warning: string | null }

export interface AdminStats {
  users: number
  usersLast7Days: number
  services: number
  servicesLast7Days: number
  walletTotal: number
  depositsTotal: number
  depositsLast30Days: number
  giftsUnused: number
  giftsUnusedAmount: number
}
export interface AdminUser { telegramId: number; username: string | null; wallet: number; services: number }
export interface AdminService {
  id: string
  name: string
  planName: string
  tone: Tone
  icon: string
  emojiId?: string | null
  ownerTelegramId: number
  ownerUsername: string | null
  priceAtTime: number
  createdAt: string
}
export interface AdminServiceDetail extends AdminService {
  planId: string
  panel: PanelKind
  usedGb: number
  totalGb: number
  expireAt: string | null
  lastOnlineAt: string | null
  subscriptionUrl: string
  status: string
  unavailable?: boolean
}
export interface AdminServicesPage { items: AdminService[]; total: number; page: number; pageSize: number }
export interface AdminChargeInput { telegramId?: number; username?: string; amount: number }

export type HistoryKind =
  | 'deposit_ton' | 'deposit_stars' | 'deposit_card' | 'admin_charge' | 'deposit'
  | 'purchase' | 'extend' | 'gift_sent' | 'gift_received' | 'trial'
  | 'tg_premium' | 'tg_stars' | 'refund_tg' | 'other'
export interface HistoryEntry {
  id: string
  kind: HistoryKind
  /** Signed: money in is positive, money out negative (Toman). */
  amount: number
  at: string
  status: 'done' | 'pending'
  subject: string | null
  /** Rebuilt from older records, so the amount or time may not be exact. */
  estimated: boolean
}
export interface HistoryPage { items: HistoryEntry[]; total: number; page: number; pageSize: number; totalIn: number; totalOut: number }

export type TelegramProductKind = 'premium' | 'stars'
export type TelegramOrderStatus = 'pending' | 'completed' | 'rejected'
export interface PremiumPackage { months: number; priceUsdt: number; priceToman: number }
export interface PremiumCatalog { packages: PremiumPackage[]; tetherRate: number }
export interface StarsPackage { amount: number; priceUsdt: number; priceToman: number }
export interface StarsCatalog { packages: StarsPackage[]; per100Usdt: number; tetherRate: number; minStars: number; maxStars: number }
export interface CreateTelegramOrderInput { productType: TelegramProductKind; quantity: number; targetUsername: string }
export interface TelegramOrder {
  id: string
  code: string
  productType: TelegramProductKind
  quantity: number
  title: string
  targetUsername: string
  priceUsdt: number
  priceToman: number
  status: TelegramOrderStatus
  createdAt: string
  processedAt: string | null
  buyerTelegramId?: number | null
  buyerUsername?: string | null
}
export interface TelegramOrdersPage { items: TelegramOrder[]; total: number; page: number; pageSize: number }
export interface AdminTelegramStore {
  premiumEnabled: boolean
  starsEnabled: boolean
  tetherRate: number | null
  pendingCount: number
  premium1mUsdt: number | null
  premium3mUsdt: number | null
  premium6mUsdt: number | null
  premium12mUsdt: number | null
  stars100Usdt: number | null
}

export class ApiError extends Error {}
