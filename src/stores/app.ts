import { create } from 'zustand'
import { api, isDemo, type Me, type Plan, type TelegramOrder, type UserService } from '@/api'
import { isTelegram } from '@/telegram/webapp'
import { E } from '@/emoji/ids'
import { preloadEmojis } from '@/emoji/player'

interface AppState {
  me: Me | null
  plans: Plan[]
  services: UserService[]
  telegramOrders: TelegramOrder[]
  servicesLoading: boolean
  loaded: boolean
  bootProgress: number
  bootStage: string
  loadError: string | null
  boot: () => Promise<void>
  refreshMe: () => Promise<void>
  refreshPlans: () => Promise<void>
  refreshServices: () => Promise<void>
  refreshTelegramOrders: () => Promise<void>
  planById: (id: string) => Plan | undefined
}

const CORE_EMOJI_IDS = [
  E.panda,
  E.buy,
  E.services,
  E.users,
  E.wallet,
  E.walletTopUp,
  E.gift,
  E.stars,
  E.premium,
  E.rocket,
  E.heart,
  E.support,
  E.earn,
  E.online,
  E.calendar,
  E.receipt,
  E.ton,
  E.coin,
  E.extend,
]

export const useApp = create<AppState>((set, get) => ({
  me: null,
  plans: [],
  services: [],
  telegramOrders: [],
  servicesLoading: false,
  loaded: false,
  bootProgress: 8,
  bootStage: 'در حال اتصال...',
  loadError: null,

  async boot() {
    set({ loadError: null, bootProgress: 12, bootStage: 'در حال دریافت اطلاعات حساب...' })
    if (!isDemo && !isTelegram) {
      set({ loadError: 'این برنامه یه مینی‌اپ تلگرامه؛ لطفاً از داخل ربات بازش کن.' })
      return
    }
    try {
      const [me, plans, services, telegramOrders] = await Promise.all([
        api.getMe(),
        api.getPlans(),
        api.getServices().catch(() => [] as UserService[]),
        api.getTelegramOrders().catch(() => [] as TelegramOrder[]),
      ])
      if (me.brandName) document.title = `${me.brandName} VPN`
      set({
        me,
        plans,
        services,
        telegramOrders,
        bootProgress: 52,
        bootStage: 'آماده‌سازی آیکون‌ها و رابط کاربری...',
      })

      const idsToWarm = [
        getBrandEmoji(me),
        ...CORE_EMOJI_IDS,
        ...plans.map((p) => p.emojiId),
      ]

      await preloadEmojis(idsToWarm, (done, total) => {
        const pct = Math.min(96, 52 + Math.round((done / Math.max(1, total)) * 44))
        set({ bootProgress: pct })
      })

      set({ bootProgress: 100, bootStage: 'آماده است', loaded: true })
    } catch (e) {
      set({ loadError: (e as Error).message })
    }
  },

  async refreshMe() {
    const me = await api.getMe()
    if (me.brandName) document.title = `${me.brandName} VPN`
    set({ me })
  },

  async refreshPlans() {
    const plans = await api.getPlans()
    set({ plans })
  },

  async refreshServices() {
    set({ servicesLoading: true })
    try {
      const services = await api.getServices()
      set({ services })
    } finally {
      set({ servicesLoading: false })
    }
  },

  async refreshTelegramOrders() {
    try {
      const telegramOrders = await api.getTelegramOrders()
      set({ telegramOrders })
    } catch {
      /* ignore if store unavailable */
    }
  },

  planById(id: string) {
    return get().plans.find((p) => p.id === id)
  },
}))

export const getBrand = (me: Me | null) => me?.brandName || 'پنجه'
export const getBrandEmoji = (me: Me | null) => me?.brandEmojiId || E.panda
export const getGiftName = (me: Me | null) => `${getBrand(me)}\u200cگیفت`
