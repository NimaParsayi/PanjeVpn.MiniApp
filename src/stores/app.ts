import { create } from 'zustand'
import { api, isDemo, type Me, type Plan, type UserService } from '@/api'
import { isTelegram } from '@/telegram/webapp'
import { E } from '@/emoji/ids'

interface AppState {
  me: Me | null
  plans: Plan[]
  services: UserService[]
  servicesLoading: boolean
  loaded: boolean
  loadError: string | null
  boot: () => Promise<void>
  refreshMe: () => Promise<void>
  refreshPlans: () => Promise<void>
  refreshServices: () => Promise<void>
  planById: (id: string) => Plan | undefined
}

export const useApp = create<AppState>((set, get) => ({
  me: null,
  plans: [],
  services: [],
  servicesLoading: false,
  loaded: false,
  loadError: null,

  async boot() {
    set({ loadError: null })
    if (!isDemo && !isTelegram) {
      set({ loadError: 'این برنامه یه مینی‌اپ تلگرامه؛ لطفاً از داخل ربات بازش کن.' })
      return
    }
    try {
      const [me, plans] = await Promise.all([api.getMe(), api.getPlans()])
      if (me.brandName) document.title = `${me.brandName} VPN`
      set({ me, plans, loaded: true })
      void get().refreshServices().catch(() => {})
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

  planById(id: string) {
    return get().plans.find((p) => p.id === id)
  },
}))

export const getBrand = (me: Me | null) => me?.brandName || 'پنجه'
export const getBrandEmoji = (me: Me | null) => me?.brandEmojiId || E.panda
export const getGiftName = (me: Me | null) => `${getBrand(me)}\u200cگیفت`
