import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Button } from 'glisse'
import { api } from '@/api'
import { useApp } from '@/stores/app'
import { useUi } from '@/stores/ui'
import { toman } from '@/utils/format'
import { celebrate } from '@/utils/confetti'
import { FIcon } from './FIcon'

export function PendingBanner() {
  const me = useApp((s) => s.me)
  const refreshMe = useApp((s) => s.refreshMe)
  const toast = useUi((s) => s.toast)
  const location = useLocation()
  const navigate = useNavigate()
  const [checking, setChecking] = useState(false)
  const [canceling, setCanceling] = useState(false)
  const [now, setNow] = useState(Date.now())

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 15_000)
    return () => window.clearInterval(id)
  }, [])

  const pending = me?.pendingDeposit
  const hidden =
    !pending ||
    location.pathname.startsWith('/wallet/deposit') ||
    new Date(pending.expiresAt).getTime() <= now

  if (hidden) return null

  async function confirm() {
    if (!pending || checking) return
    setChecking(true)
    try {
      const r = await api.checkDeposit(pending.transactionId)
      if (r.paid) {
        await refreshMe()
        celebrate()
        toast('پرداختت تایید شد و موجودی شارژ شد!', 'success')
      } else if (r.status === 'failed') {
        await refreshMe()
        toast(r.note || 'این پرداخت منقضی یا لغو شده.', 'error')
      } else {
        toast(r.note || 'هنوز واریز تایید نشده، کمی صبر کن و دوباره بزن.', 'info')
      }
    } catch (e) {
      toast((e as Error).message, 'error')
    } finally {
      setChecking(false)
    }
  }

  async function cancel() {
    if (!pending || canceling || checking) return
    setCanceling(true)
    try {
      await api.cancelDeposit(pending.transactionId)
      await refreshMe()
      toast('پرداخت در انتظار لغو شد', 'info')
    } catch (e) {
      toast((e as Error).message, 'error')
    } finally {
      setCanceling(false)
    }
  }

  return (
    <div style={{ maxWidth: 600, marginInline: 'auto', padding: 'calc(var(--content-top) + 10px) var(--gutter) 0' }}>
      <div
        className="banner banner--warning"
        style={{
          padding: '12px 14px',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <span style={{ color: 'var(--warning)', flex: 'none' }}>
          <FIcon name="clock" size={20} />
        </span>
        <div
          style={{ flex: 1, minWidth: 0, cursor: 'pointer' }}
          onClick={() => navigate('/wallet/history')}
        >
          <div style={{ fontSize: 13.5, fontWeight: 600 }}>پرداخت در انتظار تایید</div>
          <div className="num" style={{ fontSize: 12, color: 'var(--p-hint)' }}>
            مبلغ {toman(pending.priceToman)}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 'none' }}>
          <Button variant="filled" size="sm" loading={checking} disabled={canceling} onClick={confirm}>
            پرداخت کردم
          </Button>
          <Button variant="glass" destructive size="sm" loading={canceling} disabled={checking} onClick={cancel}>
            لغو
          </Button>
        </div>
      </div>
    </div>
  )
}
