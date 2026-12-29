import type { Api } from './types'
import { ApiError } from './types'
import { initData } from '@/telegram/webapp'

/**
 * Talks to a real backend. Every request carries Telegram's signed `initData`
 * so the server can verify the user (HMAC-SHA256 with the bot token).
 * Endpoints live in PanjeVPNBot/MiniApp/MiniAppEndpoints.cs.
 */
export function createHttpApi(base: string): Api {
  async function call<T>(method: 'GET' | 'POST' | 'PUT' | 'DELETE', path: string, body?: unknown): Promise<T> {
    let res: Response
    try {
      res = await fetch(`${base.replace(/\/$/, '')}${path}`, {
        method,
        headers: { 'Content-Type': 'application/json', Authorization: `tma ${initData}` },
        body: body === undefined ? undefined : JSON.stringify(body),
      })
    } catch {
      throw new ApiError('اتصال به سرور برقرار نشد، اینترنتت رو چک کن.')
    }
    if (!res.ok) {
      let msg = 'خطایی ناشناخته رخ داد'
      try { msg = (await res.json()).message ?? msg } catch { /* ignore */ }
      throw new ApiError(msg)
    }
    return res.json()
  }

  return {
    getMe: () => call('GET', '/me'),
    getPlans: () => call('GET', '/plans'),
    getServices: () => call('GET', '/services'),
    getService: (id) => call('GET', `/services/${id}`),
    createService: (i) => call('POST', '/services', i),
    claimTrial: (planId) => call('POST', `/plans/${planId}/trial`),
    extendService: ({ serviceId, ...rest }) => call('POST', `/services/${serviceId}/extend`, rest),
    startTonDeposit: (priceToman, promoCode) => call('POST', '/deposits/ton', { priceToman, promoCode: promoCode || null }),
    checkDeposit: (id) => call('POST', `/deposits/${id}/check`),
    async cancelDeposit(id) { await call('POST', `/deposits/${id}/cancel`) },
    startCardDeposit: (priceToman, promoCode) => call('POST', '/deposits/card', { priceToman, promoCode: promoCode || null }),
    startTetraPayDeposit: (priceToman, promoCode) => call('POST', '/deposits/tetrapay', { priceToman, promoCode: promoCode || null }),
    startManualCardDeposit: (priceToman, promoCode) => call('POST', '/deposits/manual-card', { priceToman, promoCode: promoCode || null }),
    async submitManualCardReceipt(id, receipt) {
      const fd = new FormData()
      fd.append('receipt', receipt)
      let res: Response
      try {
        res = await fetch(`${base.replace(/\/$/, '')}/deposits/manual-card/${id}/submit`, {
          method: 'POST',
          headers: { Authorization: `tma ${initData}` },
          body: fd,
        })
      } catch {
        throw new ApiError('اتصال به سرور برقرار نشد، اینترنتت رو چک کن.')
      }
      if (!res.ok) {
        let msg = 'ارسال رسید ناموفق بود'
        try { msg = (await res.json()).message ?? msg } catch { /* ignore */ }
        throw new ApiError(msg)
      }
    },
    startStarsDeposit: (priceToman, promoCode) => call('POST', '/deposits/stars', { priceToman, promoCode: promoCode || null }),
    previewPromo: (code, target, amountToman) => call('POST', '/promos/preview', { code, target, amountToman }),
    createGift: (amount) => call('POST', '/gifts', { amount }),
    sendBulkMessage: (text) => call('POST', '/admin/bulk-message', { text }),
    async getLogo() {
      try {
        const res = await fetch(`${base.replace(/\/$/, '')}/logo`, { headers: { Authorization: `tma ${initData}` } })
        return res.ok ? await res.blob() : null
      } catch {
        return null
      }
    },
    getHistory: (filter, page) => call('GET', `/history?filter=${filter}&page=${page}`),
    getAdminStats: () => call('GET', '/admin/stats'),
    lookupUser: (q) => call('GET', `/admin/users/lookup?q=${encodeURIComponent(q)}`),
    searchUsers: (q) => call('GET', `/admin/users/search?q=${encodeURIComponent(q)}`),
    adminCharge: (input) => call('POST', '/admin/charge', input),
    getAdminServices: (page, q) => call('GET', `/admin/services?page=${page}&q=${encodeURIComponent(q)}`),
    getAdminService: (id) => call('GET', `/admin/services/${id}`),
    toggleAdminService: (id, enabled) => call('POST', `/admin/services/${id}/toggle`, { enabled }),
    async deleteAdminService(id) { await call('DELETE', `/admin/services/${id}`) },
    getAdmins: () => call('GET', '/admin/admins'),
    addAdmin: (telegramId) => call('POST', '/admin/admins', { telegramId }),
    removeAdmin: (telegramId) => call('DELETE', `/admin/admins/${telegramId}`),
    getResellers: () => call('GET', '/admin/resellers'),
    saveReseller: (telegramId, title) => call('POST', '/admin/resellers', { telegramId, title }),
    removeReseller: (telegramId) => call('DELETE', `/admin/resellers/${telegramId}`),
    getBackups: () => call('GET', '/admin/backups'),
    createBackup: () => call('POST', '/admin/backups'),
    sendBackup: (name) => call('POST', `/admin/backups/${encodeURIComponent(name)}/send`),
    getAdminSettings: () => call('GET', '/admin/settings'),
    async setAdminSetting(key, value) { await call('PUT', `/admin/settings/${encodeURIComponent(key)}`, { value }) },
    getAdminPlans: () => call('GET', '/admin/plans'),
    saveAdminPlan: (id, input) => (id ? call('PUT', `/admin/plans/${id}`, input) : call('POST', '/admin/plans', input)),
    async deleteAdminPlan(id) { await call('DELETE', `/admin/plans/${id}`) },
    getPremiumCatalog: () => call('GET', '/telegram-store/premium'),
    getStarsCatalog: () => call('GET', '/telegram-store/stars'),
    getTelegramOrders: () => call('GET', '/telegram-store/orders'),
    createTelegramOrder: (input) => call('POST', '/telegram-store/orders', input),
    getAdminTelegramStore: () => call('GET', '/admin/telegram-store'),
    toggleAdminTelegramStore: (product) => call('POST', '/admin/telegram-store/toggle', { product }),
    getAdminTelegramOrders: (pendingOnly, page) =>
      call('GET', `/admin/telegram-store/orders?pendingOnly=${pendingOnly}&page=${page}`),
    completeTelegramOrder: (id) => call('POST', `/admin/telegram-store/orders/${id}/complete`),
    rejectTelegramOrder: (id) => call('POST', `/admin/telegram-store/orders/${id}/reject`),
    getAdminManualCards: () => call('GET', '/admin/manual-cards'),
    async getManualCardReceipt(id) {
      try {
        const res = await fetch(`${base.replace(/\/$/, '')}/admin/manual-cards/${id}/receipt`, {
          headers: { Authorization: `tma ${initData}` },
        })
        return res.ok ? await res.blob() : null
      } catch {
        return null
      }
    },
    async approveManualCard(id) { await call('POST', `/admin/manual-cards/${id}/approve`) },
    async rejectManualCard(id) { await call('POST', `/admin/manual-cards/${id}/reject`) },
    getAdminPromos: () => call('GET', '/admin/promos'),
    saveAdminPromo: (id, input) => (id ? call('PUT', `/admin/promos/${id}`, input) : call('POST', '/admin/promos', input)),
    toggleAdminPromo: (id) => call('POST', `/admin/promos/${id}/toggle`),
    async deleteAdminPromo(id) { await call('DELETE', `/admin/promos/${id}`) },
    getAdminForceJoin: () => call('GET', '/admin/force-join'),
    addAdminForceJoin: (input) => call('POST', '/admin/force-join', input),
    removeAdminForceJoin: (channel) => call('DELETE', `/admin/force-join?channel=${encodeURIComponent(channel)}`),
    async getEmoji(id) {
      try {
        const res = await fetch(`${base.replace(/\/$/, '')}/emoji/${encodeURIComponent(id)}`, { headers: { Authorization: `tma ${initData}` } })
        return res.ok ? await res.arrayBuffer() : null
      } catch {
        return null
      }
    },
  }
}
