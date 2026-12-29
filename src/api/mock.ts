import type { AdminInfo, AdminPlan, AdminSetting, BackupFile, Api, Gift, ManualCardPending, Me, Plan, ResellerInfo, TelegramOrder, UserService } from './types'
import { ApiError } from './types'
import { totalPrice } from '@/utils/pricing'
import { tgUser } from '@/telegram/webapp'

const wait = <T>(v: T, ms = 380) => new Promise<T>((r) => setTimeout(() => r(v), ms))
const rid = () => Math.random().toString(36).slice(2, 8)
const hoursAgo = (h: number) => new Date(Date.now() - h * 36e5).toISOString()
const daysAhead = (d: number) => new Date(Date.now() + d * 864e5).toISOString()

const me: Me = {
  telegramId: tgUser?.id ?? 123456789,
  username: tgUser?.username ?? 'panje_user',
  displayName: tgUser?.first_name ?? 'کاربر پنجه',
  wallet: 1_250_000,
  isAdmin: !new URLSearchParams(location.search).has('user'),
  isReseller: new URLSearchParams(location.search).has('reseller'),
  resellerTitle: 'Nima',
  brandName: 'پنجه',
  brandEmojiId: '5841217859715342402',
  cardPayments: true,
  tetraPayPayments: true,
  manualCardPayments: true,
  isOwner: !new URLSearchParams(location.search).has('user'),
  supportUsername: 'PanjeSupport',
  telegramPremiumEnabled: true,
  telegramStarsEnabled: true,
  minDeposits: { ton: 100_000, stars: 50_000, card: 200_000, tetraPay: 50_000, manualCard: 50_000 },
  pendingDeposit: new URLSearchParams(location.search).has('pending') ? { transactionId: 'cdemo', priceToman: 500_000, createdAt: new Date().toISOString(), expiresAt: new Date(Date.now() + 30 * 6e4).toISOString() } : null,
}

const plans: Plan[] = [
  {
    id: 'p-fast', name: 'پنجه پرسرعت', icon: 'flash', tone: 'primary',
    description: 'مناسب گیم، تماس تصویری و استریم؛ کمترین پینگ و بیشترین پایداری.',
    pricePerGb: 9000, days: [7, 14, 30, 60, 90], dayMultiplier: 1.5,
    minSize: 5, maxSize: 200, sizeMultiplication: 2, resellersOnly: false,
  },
  {
    id: 'p-eco', name: 'پنجه اقتصادی', icon: 'leaf', tone: 'success',
    description: 'گزینه‌ی به‌صرفه برای مصرف روزمره و وب‌گردی با قیمت هر گیگ پایین‌تر.',
    pricePerGb: 5500, days: [14, 30, 60, 90], dayMultiplier: 1.4,
    minSize: 10, maxSize: 300, sizeMultiplication: -1, resellersOnly: false,
  },
  {
    id: 'p-unlimited', name: 'پنجه نامحدود', icon: 'infinity', tone: 'danger',
    description: 'بدون محدودیت حجم برای یک کاربر؛ قیمت ثابت بر اساس مدت زمان.',
    pricePerGb: 240000, days: [30, 60, 90], dayMultiplier: 1.8,
    minSize: 0, maxSize: 0, sizeMultiplication: -1, resellersOnly: false,
  },
  {
    id: 'p-reseller', name: 'پکیج نماینده', icon: 'people', tone: 'primary',
    description: 'تعرفه‌ی ویژه‌ی نماینده‌ها برای فروش مجدد.',
    pricePerGb: 3500, days: [30, 60, 90], dayMultiplier: 1.3,
    minSize: 20, maxSize: -1, sizeMultiplication: 2, resellersOnly: true,
  },
]

const services: UserService[] = [
  {
    id: 's1', name: `${me.telegramId}-aB3xK`, planId: 'p-fast', planName: 'پنجه پرسرعت', icon: 'flash', tone: 'primary',
    usedGb: 18.4, totalGb: 40, expireAt: daysAhead(17.3), lastOnlineAt: hoursAgo(0.2),
    subscriptionUrl: 'https://sub.panjevpn.example/sub/aB3xKq9Lm2Zt8W', priceAtTime: 540000, createdAt: hoursAgo(300),
  },
  {
    id: 's2', name: `${me.telegramId}-laptop`, planId: 'p-eco', planName: 'پنجه اقتصادی', icon: 'leaf', tone: 'success',
    usedGb: 47.9, totalGb: 50, expireAt: daysAhead(2.1), lastOnlineAt: hoursAgo(5),
    subscriptionUrl: 'https://sub.panjevpn.example/sub/laptopZ81nQw3Er5', priceAtTime: 390000, createdAt: hoursAgo(700),
  },
  {
    id: 's3', name: `${me.telegramId}-family`, planId: 'p-unlimited', planName: 'پنجه نامحدود', icon: 'infinity', tone: 'danger',
    usedGb: 212.6, totalGb: 0, expireAt: daysAhead(41), lastOnlineAt: hoursAgo(26),
    subscriptionUrl: 'https://sub.panjevpn.example/sub/familyP0oIu7yTr4', priceAtTime: 432000, createdAt: hoursAgo(200),
  },
]

const claimedTrials = new Set<string>()
const deposits = new Map<string, { amount: number; checks: number; done: boolean; stars?: boolean; card?: boolean }>()
deposits.set('cdemo', { amount: 500_000, checks: 0, done: false, card: true }) // the demo "pending" payment (?pending)

const find = (id: string) => {
  const s = services.find((x) => x.id === id)
  if (!s) throw new ApiError('سرویس پیدا نشد')
  return s
}
const planOf = (id: string) => {
  const p = plans.find((x) => x.id === id)
  if (!p) throw new ApiError('پلن پیدا نشد')
  return p
}
const charge = (amount: number) => {
  if (me.wallet < amount) throw new ApiError('موجودی حسابت کافی نیست، لطفاً اول کیف پولتو شارژ کن.')
  me.wallet -= amount
}

const admins: AdminInfo[] = [
  { telegramId: 123456789, username: 'owner', isOwner: true, isMe: true },
  { telegramId: 555000074, username: 'user_2', isOwner: false, isMe: false },
]

const resellers: ResellerInfo[] = [
  { telegramId: 555000037, username: 'user_1', title: 'Nima', wallet: 1_250_000, services: 14 },
]

const backups: BackupFile[] = [
  { name: 'panje-20260701-030000-auto.json.gz', size: 412_000, createdAt: hoursAgo(5), kind: 'auto' },
  { name: 'panje-20260630-030000-auto.json.gz', size: 405_000, createdAt: hoursAgo(29), kind: 'auto' },
  { name: 'panje-20260629-101500-manual.json.gz', size: 398_000, createdAt: hoursAgo(60), kind: 'manual' },
]

const adminSettings: AdminSetting[] = [
  { key: 'pasarguard.url', title: 'آدرس API پنل پاسارگارد', group: 'پاسارگارد', secret: false, hint: 'مثال: https://panel.example.com/api/', isSet: true, preview: 'https://panel.example.com/api/' },
  { key: 'pasarguard.username', title: 'نام کاربری پاسارگارد', group: 'پاسارگارد', secret: false, hint: null, isSet: true, preview: 'admin' },
  { key: 'pasarguard.password', title: 'رمز پاسارگارد', group: 'پاسارگارد', secret: true, hint: null, isSet: true, preview: '••••2233' },
  { key: 'sanaei.url', title: 'آدرس API پنل سنایی', group: 'سنایی', secret: false, hint: 'مثال: http://1.2.3.4:2053/PATH/panel/api/', isSet: false, preview: '' },
  { key: 'sanaei.token', title: 'توکن API سنایی', group: 'سنایی', secret: true, hint: null, isSet: false, preview: '' },
  { key: 'ton.wallet', title: 'آدرس کیف پول TON', group: 'TON', secret: false, hint: null, isSet: true, preview: 'EQAeo-MyoVjI5XCQJwojG4oiY89ByzLT7iaovCrWqSPOivez' },
  { key: 'support.username', title: 'آیدی پشتیبانی', group: 'عمومی', secret: false, hint: 'بدون @، مثال: MySupport', isSet: true, preview: 'FiaSupport' },
  { key: 'trial.gb', title: 'حجم سرویس تست (گیگ)', group: 'عمومی', secret: false, hint: 'یه عدد، مثلاً 1', isSet: true, preview: '1' },
  { key: 'deposit.min.tetrapay', title: 'حداقل شارژ تتراپی (تومان)', group: 'حداقل شارژ درگاه‌ها', secret: false, hint: 'پیش‌فرض 200000 تومان', isSet: true, preview: '50000' },
  { key: 'deposit.min.card', title: 'حداقل شارژ کارت‌به‌کارت تون‌پیز (تومان)', group: 'حداقل شارژ درگاه‌ها', secret: false, hint: 'پیش‌فرض 200000 تومان', isSet: true, preview: '200000' },
  { key: 'deposit.min.ton', title: 'حداقل شارژ TON (تومان)', group: 'حداقل شارژ درگاه‌ها', secret: false, hint: 'پیش‌فرض 200000 تومان', isSet: true, preview: '100000' },
  { key: 'deposit.min.stars', title: 'حداقل شارژ استارز (تومان)', group: 'حداقل شارژ درگاه‌ها', secret: false, hint: 'پیش‌فرض 200000 تومان', isSet: true, preview: '50000' },
]

const adminPlans: AdminPlan[] = [
  { id: 'ap1', name: 'اقتصادی', description: 'مناسب وب‌گردی و شبکه‌های اجتماعی', emojiId: null, color: 'Primary', inboundIds: [1, 3], panel: 'pasarguard', pricePerGb: 10_000, days: [7, 14, 30, 60, 90], dayMultiplier: 1.5, minSize: 5, maxSize: 100, sizeMultiplication: 2, resellersOnly: false, warning: null },
  { id: 'ap2', name: 'نامحدود', description: 'بدون محدودیت حجم', emojiId: null, color: 'Success', inboundIds: [], panel: 'sanaei', pricePerGb: 250_000, days: [30, 60], dayMultiplier: 1.8, minSize: 0, maxSize: -1, sizeMultiplication: -1, resellersOnly: false, warning: 'شناسه گروه/اینباند هنوز تنظیم نشده؛ تا اون موقع خرید این پلن خطا می‌ده.' },
]

export const mockApi: Api = {
  getMe: () => wait({ ...me }, 250),
  getPlans: () => wait(plans.filter((p) => p.resellersOnly === me.isReseller).map((p) => ({
    ...p, trial: { status: claimedTrials.has(p.id) ? 'claimed' : 'available', gb: 1, days: 2 },
  } as Plan))),
  async claimTrial(planId) {
    const p = planOf(planId)
    if (claimedTrials.has(p.id)) throw new ApiError('برای این پلن قبلاً سرویس تست گرفتی؛ هر پلن فقط یک‌بار تست داره.')
    claimedTrials.add(p.id)
    const s: UserService = {
      id: `s${rid()}`, name: `${me.telegramId}-test-${rid()}`, planId: p.id, planName: p.name, icon: p.icon, tone: p.tone,
      usedGb: 0, totalGb: 1, expireAt: daysAhead(2), lastOnlineAt: null,
      subscriptionUrl: `https://sub.panjevpn.example/sub/${rid()}${rid()}`, priceAtTime: 0, createdAt: new Date().toISOString(),
    }
    services.unshift(s)
    return wait({ ...s }, 800)
  },
  getServices: () => wait([...services].sort((a, b) => b.createdAt.localeCompare(a.createdAt))),
  getService: (id) => wait({ ...find(id) }, 300),

  async createService({ planId, size, daysIndex, name }) {
    const p = planOf(planId)
    const price = totalPrice(p, size, daysIndex)
    charge(price)
    const s: UserService = {
      id: `s${rid()}`, name: `${me.telegramId}-${name}`, planId: p.id, planName: p.name, icon: p.icon, tone: p.tone,
      usedGb: 0, totalGb: size, expireAt: daysAhead(p.days[daysIndex]), lastOnlineAt: null,
      subscriptionUrl: `https://sub.panjevpn.example/sub/${rid()}${rid()}${rid()}`,
      priceAtTime: price, createdAt: new Date().toISOString(),
    }
    services.unshift(s)
    return wait({ ...s }, 900)
  },

  async extendService({ serviceId, size, daysIndex }) {
    const s = find(serviceId)
    const p = planOf(s.planId)
    const price = totalPrice(p, size, daysIndex)
    charge(price)
    s.totalGb += size
    s.expireAt = daysAhead(p.days[daysIndex]) // time restarts from now; data is added (same as the bot)
    s.priceAtTime = price
    return wait({ ...s }, 900)
  },

  async startTonDeposit(priceToman) {
    const id = `t${rid()}`
    deposits.set(id, { amount: priceToman, checks: 0, done: false })
    return wait({
      transactionId: id,
      priceToman,
      priceTon: Math.round((priceToman / 168_000) * 1e5) / 1e5,
      walletAddress: 'UQBvW8Z5huBkMJYdnfAEM5JqTNkuWX3diqYENkWsIL0XggGG',
      memo: rid().toUpperCase() + rid().toUpperCase() + rid().toUpperCase(),
      expiresAt: new Date(Date.now() + 30 * 6e4).toISOString(),
    })
  },

  async checkDeposit(id) {
    const d = deposits.get(id)
    if (!d) throw new ApiError('تراکنش پیدا نشد')
    d.checks++
    await wait(null, 1100)
    if (d.checks < 2 && !d.stars) return { paid: false, status: d.card ? 'processing' : 'pending', note: d.card ? 'پرداختت ثبت شد و در حال تأییده؛ چند لحظه بعد دوباره چک کن.' : null } // demo: arrives on the 2nd check
    if (!d.done) { d.done = true; me.wallet += d.amount }
    return { paid: true, status: 'paid', note: null }
  },

  async startCardDeposit(priceToman) {
    const id = `c${rid()}`
    deposits.set(id, { amount: priceToman, checks: 0, done: false, card: true })
    return wait({ transactionId: id, priceToman, payToman: priceToman + 37, payUrl: 'https://pay.tonpays.online/i/demo', telegramUrl: 'https://t.me/TonPaysInvoiceBot?start=inv_demo' })
  },

  async startTetraPayDeposit(priceToman) {
    const id = `tp${rid()}`
    deposits.set(id, { amount: priceToman, checks: 0, done: false, card: true })
    return wait({ transactionId: id, priceToman, payToman: priceToman, payUrl: 'https://tetrapay.online/pay/demo', telegramUrl: 'https://t.me/Tetra98_Bot?start=pay_demo' })
  },

  async startStarsDeposit(priceToman) {
    const id = `t${rid()}`
    deposits.set(id, { amount: priceToman, checks: 0, done: false, stars: true })
    return wait({
      transactionId: id,
      invoiceLink: `https://t.me/$demo-${id}`,
      priceToman,
      priceStars: Math.round(priceToman / (101_000 * 0.0165)),
    })
  },

  async createGift(amount) {
    if (amount <= 0) throw new ApiError('مبلغ پنجه‌گیفت نمی‌تونه صفر باشه!')
    charge(amount)
    const gift: Gift = { id: rid(), amount, link: `https://t.me/PanjeVPNBot?start=activeGift_${crypto.randomUUID()}` }
    return wait(gift, 700)
  },

  getEmoji: async () => null, // no bot in demo mode → components fall back to vector icons
  getLogo: async () => null,

  getHistory(filter, page) {
    const at = (h: number) => new Date(Date.now() - h * 36e5).toISOString()
    const all = [
      { id: 'h1', kind: 'deposit_stars', amount: 400_000, at: at(0.2), status: 'pending', subject: null, estimated: false },
      { id: 'h2', kind: 'extend', amount: -90_000, at: at(5), status: 'done', subject: `${me.telegramId}-aB3xK`, estimated: false },
      { id: 'h3', kind: 'deposit_ton', amount: 1_000_000, at: at(7), status: 'done', subject: null, estimated: false },
      { id: 'h4', kind: 'gift_sent', amount: -50_000, at: at(30), status: 'done', subject: null, estimated: false },
      { id: 'h5', kind: 'purchase', amount: -67_500, at: at(52), status: 'done', subject: `${me.telegramId}-laptop`, estimated: false },
      { id: 'h6', kind: 'admin_charge', amount: 100_000, at: at(76), status: 'done', subject: null, estimated: false },
      { id: 'h7', kind: 'gift_received', amount: 45_000, at: at(100), status: 'done', subject: null, estimated: true },
      { id: 'h8', kind: 'purchase', amount: -120_000, at: at(300), status: 'done', subject: `${me.telegramId}-family`, estimated: true },
      { id: 'h9', kind: 'deposit_stars', amount: 200_000, at: at(320), status: 'done', subject: null, estimated: false },
    ] as import('./types').HistoryEntry[]
    const shown = all.filter((e) => filter === 'all' || (filter === 'in' ? e.amount > 0 : e.amount < 0))
    const done = all.filter((e) => e.status === 'done')
    return wait({
      items: shown.slice((page - 1) * 30, page * 30), total: shown.length, page, pageSize: 30,
      totalIn: done.filter((e) => e.amount > 0).reduce((a, e) => a + e.amount, 0),
      totalOut: -done.filter((e) => e.amount < 0).reduce((a, e) => a + e.amount, 0),
    })
  },

  getAdminStats: () => wait({
    users: 1280, usersLast7Days: 64, services: 912, servicesLast7Days: 41, walletTotal: 38_450_000,
    depositsTotal: 412_000_000, depositsLast30Days: 96_500_000, giftsUnused: 7, giftsUnusedAmount: 1_450_000,
  }),
  async lookupUser(q) {
    const key = q.trim().replace(/^@/, '')
    if (!key || key === 'nobody') throw new ApiError('کاربری با این مشخصات پیدا نشد (باید قبلاً ربات رو استارت کرده باشه).')
    return wait({ telegramId: /^\d+$/.test(key) ? Number(key) : 555000111, username: /^\d+$/.test(key) ? null : key, wallet: 120_000, services: 2 })
  },
  async searchUsers(q) {
    const key = q.trim().replace(/^@/, '').toLowerCase()
    const all = Array.from({ length: 12 }, (_, i) => ({ telegramId: 555000000 + i * 37, username: i % 3 ? `user_${i}` : null, wallet: 50_000 * i, services: i % 4 }))
    return wait(key ? all.filter((u) => String(u.telegramId).startsWith(key) || (u.username ?? '').includes(key)).slice(0, 8) : [], 250)
  },
  async adminCharge({ telegramId, username, amount }) {
    if (amount <= 0) throw new ApiError('مبلغ باید بیشتر از صفر باشه.')
    return wait({ telegramId: telegramId ?? 555000111, username: username ?? null, wallet: 120_000 + amount, services: 2 }, 700)
  },
  getAdminServices: (page, q) => {
    const all = Array.from({ length: 47 }, (_, i) => ({
      id: `a${i}`, name: `${555000000 + (i % 9)}-demo${String(i).padStart(2, '0')}`, planName: plans[i % 3].name,
      tone: plans[i % 3].tone, icon: plans[i % 3].icon, emojiId: null, ownerTelegramId: 555000000 + (i % 9),
      ownerUsername: i % 2 ? `user_${i % 9}` : null, priceAtTime: 90_000 + i * 1_500, createdAt: hoursAgo(i * 9),
    })).filter((s) => !q.trim() || `${s.name} ${s.ownerUsername ?? ''} ${s.ownerTelegramId}`.toLowerCase().includes(q.trim().replace(/^@/, '').toLowerCase()))
    return wait({ items: all.slice((page - 1) * 20, page * 20), total: all.length, page, pageSize: 20 })
  },
  getAdminService: (id) => {
    const idx = Number(id.replace(/^a/, '')) || 0
    return wait({
      id,
      name: `${555000000 + (idx % 9)}-demo${String(idx).padStart(2, '0')}`,
      planId: plans[idx % 3].id,
      planName: plans[idx % 3].name,
      panel: idx % 2 === 0 ? 'pasarguard' : 'sanaei',
      tone: plans[idx % 3].tone,
      icon: plans[idx % 3].icon,
      emojiId: null,
      ownerTelegramId: 555000000 + (idx % 9),
      ownerUsername: idx % 2 ? `user_${idx % 9}` : null,
      priceAtTime: 90_000 + idx * 1_500,
      createdAt: hoursAgo(idx * 9),
      usedGb: 12.4,
      totalGb: 50,
      expireAt: new Date(Date.now() + 18 * 86400_000).toISOString(),
      lastOnlineAt: hoursAgo(2),
      subscriptionUrl: `https://sub.example.com/${id}`,
      status: idx % 5 === 0 ? 'disabled' : 'active',
      unavailable: false,
    })
  },
  toggleAdminService: (id, enabled) => {
    const idx = Number(id.replace(/^a/, '')) || 0
    return wait({
      id,
      name: `${555000000 + (idx % 9)}-demo${String(idx).padStart(2, '0')}`,
      planId: plans[idx % 3].id,
      planName: plans[idx % 3].name,
      panel: idx % 2 === 0 ? 'pasarguard' : 'sanaei',
      tone: plans[idx % 3].tone,
      icon: plans[idx % 3].icon,
      emojiId: null,
      ownerTelegramId: 555000000 + (idx % 9),
      ownerUsername: idx % 2 ? `user_${idx % 9}` : null,
      priceAtTime: 90_000 + idx * 1_500,
      createdAt: hoursAgo(idx * 9),
      usedGb: 12.4,
      totalGb: 50,
      expireAt: new Date(Date.now() + 18 * 86400_000).toISOString(),
      lastOnlineAt: hoursAgo(2),
      subscriptionUrl: `https://sub.example.com/${id}`,
      status: enabled ? 'active' : 'disabled',
      unavailable: false,
    }, 500)
  },
  deleteAdminService: () => wait(undefined, 500),

  getAdmins: () => wait(admins.map((a) => ({ ...a }))),
  getAdminForceJoin: () => wait([]),
  addAdminForceJoin: (input) => wait([{
    channel: input.channel,
    title: input.title ?? null,
    url: input.url ?? (input.channel.startsWith('@') ? `https://t.me/${input.channel.slice(1)}` : null),
    displayTitle: input.title || input.channel,
  }], 300),
  removeAdminForceJoin: () => wait([], 300),
  async addAdmin(telegramId) {
    if (!admins.some((a) => a.telegramId === telegramId)) admins.push({ telegramId, username: telegramId % 2 ? `user_${telegramId % 100}` : null, isOwner: false, isMe: false })
    return wait(admins.map((a) => ({ ...a })), 400)
  },
  async removeAdmin(telegramId) {
    const i = admins.findIndex((a) => a.telegramId === telegramId)
    if (i >= 0 && !admins[i].isOwner && !admins[i].isMe) admins.splice(i, 1)
    return wait(admins.map((a) => ({ ...a })), 400)
  },
  getResellers: () => wait(resellers.map((r) => ({ ...r }))),
  async saveReseller(telegramId, rawTitle) {
    const title = rawTitle.trim()
    if (!/^[A-Za-z0-9_]{2,20}$/.test(title)) throw new ApiError('پیشوند نماینده باید ۲ تا ۲۰ کاراکتر و فقط شامل حروف انگلیسی، عدد و _ باشد.')
    if (resellers.some((r) => r.telegramId !== telegramId && r.title.toLowerCase() === title.toLowerCase()))
      throw new ApiError('این پیشوند قبلاً برای نماینده دیگه‌ای ثبت شده.')
    const existing = resellers.find((r) => r.telegramId === telegramId)
    if (existing) existing.title = title
    else resellers.push({ telegramId, username: telegramId % 2 ? `user_${telegramId % 100}` : null, title, wallet: 150_000, services: 0 })
    return wait(resellers.map((r) => ({ ...r })), 400)
  },
  async removeReseller(telegramId) {
    const i = resellers.findIndex((r) => r.telegramId === telegramId)
    if (i >= 0) resellers.splice(i, 1)
    return wait(resellers.map((r) => ({ ...r })), 400)
  },
  getBackups: () => wait({ items: [...backups], intervalHours: 24, keep: 14, sendToTelegram: true }),
  async createBackup() {
    backups.unshift({ name: `panje-${Date.now()}-manual.json.gz`, size: 420_000, createdAt: new Date().toISOString(), kind: 'manual' })
    return wait({ items: [...backups], intervalHours: 24, keep: 14, sendToTelegram: true }, 900)
  },
  sendBackup: async () => wait({ sent: true, reason: null }, 600),
  getAdminSettings: () => wait(adminSettings.map((x) => ({ ...x }))),
  async setAdminSetting(key, value) {
    const num = value.trim() ? Number(value.trim()) : null
    if (key === 'tg.premium.1m.usdt') { mockTgStore.m1 = num; return wait(undefined, 300) }
    if (key === 'tg.premium.3m.usdt') { mockTgStore.m3 = num; return wait(undefined, 300) }
    if (key === 'tg.premium.6m.usdt') { mockTgStore.m6 = num; return wait(undefined, 300) }
    if (key === 'tg.premium.12m.usdt') { mockTgStore.m12 = num; return wait(undefined, 300) }
    if (key === 'tg.stars.100.usdt') { mockTgStore.stars100 = num; return wait(undefined, 300) }
    if (key === 'deposit.min.ton' && me.minDeposits) me.minDeposits.ton = num || 200_000
    if (key === 'deposit.min.stars' && me.minDeposits) me.minDeposits.stars = num || 200_000
    if (key === 'deposit.min.card' && me.minDeposits) me.minDeposits.card = num || 200_000
    if (key === 'deposit.min.tetrapay' && me.minDeposits) me.minDeposits.tetraPay = num || 200_000
    const s = adminSettings.find((x) => x.key === key)
    if (!s) throw new ApiError('تنظیم ناشناخته است.')
    s.isSet = !!value.trim()
    s.preview = !value.trim() ? '' : s.secret ? `••••${value.trim().slice(-4)}` : value.trim()
    return wait(undefined, 400)
  },
  getAdminPlans: () => wait(adminPlans.map((p) => ({ ...p }))),
  async saveAdminPlan(id, input) {
    if (!input.name.trim()) throw new ApiError('نام باید بین ۱ تا ۴۰ کاراکتر باشه.')
    const saved = { ...input, id: id ?? `p${Date.now()}`, warning: input.inboundIds.length > 0 ? null : 'شناسه گروه/اینباند هنوز تنظیم نشده؛ تا اون موقع خرید این پلن خطا می‌ده.' }
    const i = adminPlans.findIndex((p) => p.id === saved.id)
    if (i >= 0) adminPlans[i] = saved; else adminPlans.push(saved)
    return wait({ ...saved }, 500)
  },
  async deleteAdminPlan(id) {
    const i = adminPlans.findIndex((p) => p.id === id)
    if (i >= 0) adminPlans.splice(i, 1)
    return wait(undefined, 400)
  },

  sendBulkMessage: async () => wait({ total: 1280, success: 1243, failed: 37 }, 1800),

  // ── Telegram Premium & Stars Store (mock) ─────────────────────────────
  async getPremiumCatalog() {
    if (!me.telegramPremiumEnabled) throw new ApiError('فروش پرمیوم تلگرام فعلاً غیرفعاله.')
    const rate = mockTgStore.tetherRate
    const packages = ([
      [1, mockTgStore.m1],
      [3, mockTgStore.m3],
      [6, mockTgStore.m6],
      [12, mockTgStore.m12],
    ] as [number, number | null][])
      .filter(([, u]) => u != null && u > 0)
      .map(([months, priceUsdt]) => ({
        months,
        priceUsdt: priceUsdt!,
        priceToman: Math.ceil((priceUsdt! * rate) / 1000) * 1000,
      }))
    return wait({ packages, tetherRate: rate }, 300)
  },
  async getStarsCatalog() {
    if (!me.telegramStarsEnabled) throw new ApiError('فروش استارز تلگرام فعلاً غیرفعاله.')
    const rate = mockTgStore.tetherRate
    const per100 = mockTgStore.stars100 ?? 1.8
    const presets = [50, 100, 150, 250, 500, 1000, 2500, 5000]
    const packages = presets.map((amount) => {
      const priceUsdt = Math.round(((per100 * amount) / 100) * 10000) / 10000
      return { amount, priceUsdt, priceToman: Math.ceil((priceUsdt * rate) / 1000) * 1000 }
    })
    return wait({ packages, per100Usdt: per100, tetherRate: rate, minStars: 50, maxStars: 100_000 }, 300)
  },
  getTelegramOrders: () => wait(mockTgOrders.map((o) => ({ ...o })), 250),
  async createTelegramOrder({ productType, quantity, targetUsername }) {
    const clean = targetUsername.trim().replace(/^https?:\/\/t\.me\//i, '').replace(/^t\.me\//i, '').replace(/^@/, '').replace(/\/$/, '')
    if (!/^[A-Za-z][A-Za-z0-9_]{3,31}$/.test(clean))
      throw new ApiError('یوزرنیم تلگرام معتبر نیست. باید با حرف انگلیسی شروع بشه و بین ۴ تا ۳۲ کاراکتر باشه.')
    let priceUsdt = 0
    if (productType === 'premium') {
      const map: Record<number, number | null> = { 1: mockTgStore.m1, 3: mockTgStore.m3, 6: mockTgStore.m6, 12: mockTgStore.m12 }
      priceUsdt = map[quantity] ?? 0
      if (!priceUsdt) throw new ApiError('این پلن پرمیوم فعال نیست.')
    } else {
      if (quantity < 50 || quantity > 100_000) throw new ApiError('تعداد استارز باید بین ۵۰ تا ۱۰۰,۰۰۰ باشه.')
      priceUsdt = Math.round((((mockTgStore.stars100 ?? 1.8) * quantity) / 100) * 10000) / 10000
    }
    const priceToman = Math.ceil((priceUsdt * mockTgStore.tetherRate) / 1000) * 1000
    charge(priceToman)
    const id = `tg-${rid()}`
    const order: TelegramOrder = {
      id,
      code: id.slice(-8).toUpperCase(),
      productType,
      quantity,
      title: productType === 'premium' ? `پرمیوم تلگرام ${quantity} ماهه` : `${quantity.toLocaleString('en-US')} استارز تلگرام`,
      targetUsername: clean,
      priceUsdt,
      priceToman,
      status: 'pending',
      createdAt: new Date().toISOString(),
      processedAt: null,
      buyerTelegramId: me.telegramId,
      buyerUsername: me.username ?? null,
    }
    mockTgOrders.unshift(order)
    return wait({ ...order }, 550)
  },
  getAdminTelegramStore: () =>
    wait({
      premiumEnabled: !!me.telegramPremiumEnabled,
      starsEnabled: !!me.telegramStarsEnabled,
      tetherRate: mockTgStore.tetherRate,
      pendingCount: mockTgOrders.filter((o) => o.status === 'pending').length,
      premium1mUsdt: mockTgStore.m1,
      premium3mUsdt: mockTgStore.m3,
      premium6mUsdt: mockTgStore.m6,
      premium12mUsdt: mockTgStore.m12,
      stars100Usdt: mockTgStore.stars100,
    }, 250),
  async toggleAdminTelegramStore(product) {
    if (product === 'premium') {
      me.telegramPremiumEnabled = !me.telegramPremiumEnabled
      return wait({ enabled: me.telegramPremiumEnabled }, 250)
    }
    me.telegramStarsEnabled = !me.telegramStarsEnabled
    return wait({ enabled: me.telegramStarsEnabled }, 250)
  },
  getAdminTelegramOrders(pendingOnly, page) {
    const filtered = pendingOnly ? mockTgOrders.filter((o) => o.status === 'pending') : mockTgOrders
    return wait({ items: filtered.slice((page - 1) * 15, page * 15).map((o) => ({ ...o })), total: filtered.length, page, pageSize: 15 }, 250)
  },
  async completeTelegramOrder(id) {
    const o = mockTgOrders.find((x) => x.id === id)
    if (!o || o.status !== 'pending') throw new ApiError('این سفارش قبلاً تعیین تکلیف شده.')
    o.status = 'completed'
    o.processedAt = new Date().toISOString()
    return wait({ ...o }, 400)
  },
  async cancelDeposit(transactionId) {
    deposits.delete(transactionId)
    if (me.pendingDeposit?.transactionId === transactionId) me.pendingDeposit = null
    return wait(undefined, 250)
  },
  async startManualCardDeposit(priceToman) {
    const id = `mc-${rid()}`
    deposits.set(id, { amount: priceToman, checks: 0, done: false, card: true })
    return wait({
      transactionId: id,
      priceToman,
      cardNumber: '6037-9975-1234-5678',
      cardHolder: 'نیما پارسایی',
      cardBank: 'بانک ملی',
      expiresAt: new Date(Date.now() + 2 * 36e5).toISOString(),
    }, 350)
  },
  async submitManualCardReceipt(transactionId, receipt) {
    const d = deposits.get(transactionId)
    mockReceiptBlobs.set(transactionId, receipt)
    if (d && !mockManualCards.some((x) => x.transactionId === transactionId)) {
      mockManualCards.unshift({
        transactionId,
        priceToman: d.amount,
        reference: null,
        createdAt: new Date().toISOString(),
        buyerTelegramId: me.telegramId,
        buyerUsername: me.username ?? null,
      })
    }
    return wait(undefined, 350)
  },
  getAdminManualCards: () => wait(mockManualCards.map((x) => ({ ...x })), 250),
  getManualCardReceipt: (id) => wait(mockReceiptBlobs.get(id) ?? null, 150),
  async approveManualCard(id) {
    const i = mockManualCards.findIndex((x) => x.transactionId === id)
    if (i >= 0) {
      const item = mockManualCards.splice(i, 1)[0]
      if (item.buyerTelegramId === me.telegramId) me.wallet += item.priceToman
    }
    const d = deposits.get(id)
    if (d) d.done = true
    return wait(undefined, 350)
  },
  async rejectManualCard(id) {
    const i = mockManualCards.findIndex((x) => x.transactionId === id)
    if (i >= 0) mockManualCards.splice(i, 1)
    deposits.delete(id)
    return wait(undefined, 350)
  },
  async rejectTelegramOrder(id) {
    const o = mockTgOrders.find((x) => x.id === id)
    if (!o || o.status !== 'pending') throw new ApiError('این سفارش قبلاً تعیین تکلیف شده.')
    o.status = 'rejected'
    o.processedAt = new Date().toISOString()
    if (o.buyerTelegramId === me.telegramId) me.wallet += o.priceToman
    return wait({ ...o }, 400)
  },
  async previewPromo(code, _target, amountToman) {
    const slug = code.trim().toUpperCase()
    if (!slug) throw new ApiError('کد تخفیف را وارد کن.')
    const disc = Math.floor(amountToman * 0.2)
    return wait({ slug, discountType: 'percent', value: 20, originalAmount: amountToman, discountToman: disc, finalAmount: Math.max(0, amountToman - disc) }, 250)
  },
  getAdminPromos: () => wait([], 200),
  saveAdminPromo: async (id, input) => wait({
    id: id ?? `promo-${Date.now()}`,
    slug: input.slug.trim().toUpperCase(),
    discountType: input.discountType,
    value: input.value,
    maxDiscountToman: input.maxDiscountToman,
    minOrderToman: input.minOrderToman,
    scope: input.scope,
    maxUses: input.maxUses,
    usedCount: 0,
    expiresAt: input.expiresAt,
    isActive: input.isActive ?? true,
    note: input.note ?? null,
    createdAt: new Date().toISOString(),
  }, 250),
  toggleAdminPromo: async () => { throw new ApiError('در حالت دمو پشتیبانی نمی‌شود.') },
  deleteAdminPromo: async () => wait(undefined, 200),
}

const mockTgStore = {
  tetherRate: 88_500,
  m1: 4.5 as number | null,
  m3: 13.5 as number | null,
  m6: 18 as number | null,
  m12: 32 as number | null,
  stars100: 1.8 as number | null,
}

const mockReceiptBlobs = new Map<string, Blob>()
const mockManualCards: ManualCardPending[] = [
  {
    transactionId: 'mc-demo-1',
    priceToman: 350_000,
    reference: '7482',
    createdAt: hoursAgo(0.2),
    buyerTelegramId: 555000037,
    buyerUsername: 'user_1',
  },
]

const mockTgOrders: TelegramOrder[] = [
  {
    id: 'tg-demo-1',
    code: 'A4F9C21B',
    productType: 'premium',
    quantity: 3,
    title: 'پرمیوم تلگرام 3 ماهه',
    targetUsername: 'panje_user',
    priceUsdt: 13.5,
    priceToman: 1_195_000,
    status: 'pending',
    createdAt: hoursAgo(0.4),
    processedAt: null,
    buyerTelegramId: 123456789,
    buyerUsername: 'panje_user',
  },
  {
    id: 'tg-demo-2',
    code: 'B71E8D04',
    productType: 'stars',
    quantity: 250,
    title: '250 استارز تلگرام',
    targetUsername: 'nima_dev',
    priceUsdt: 4.5,
    priceToman: 399_000,
    status: 'completed',
    createdAt: hoursAgo(14),
    processedAt: hoursAgo(13.2),
    buyerTelegramId: 555000037,
    buyerUsername: 'user_1',
  },
]
