import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Sheet } from 'glisse'
import { api, type ManualCardPending } from '@/api'
import { useApp } from '@/stores/app'
import { useUi } from '@/stores/ui'
import { date, fa, timeOfDay, toman } from '@/utils/format'
import { ConfirmSheet } from '@/components/ConfirmSheet'
import { FIcon } from '@/components/FIcon'
import { PageTitle } from '@/components/PageTitle'
import { Tag } from '@/components/Tag'

function ReceiptThumb({ txId, onZoom }: { txId: string; onZoom: (url: string) => void }) {
  const [url, setUrl] = useState<string | null>(null)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    let alive = true
    let created: string | null = null
    api.getManualCardReceipt(txId).then((blob) => {
      if (!alive) return
      if (blob) {
        created = URL.createObjectURL(blob)
        setUrl(created)
      }
      setLoaded(true)
    })
    return () => {
      alive = false
      if (created) URL.revokeObjectURL(created)
    }
  }, [txId])

  if (!loaded) return <div className="skeleton" style={{ height: 140, borderRadius: 14 }} />
  if (!url) return <div style={{ fontSize: 12.5, color: 'var(--p-hint)' }}>تصویر رسید در دسترس نیست.</div>

  return (
    <button
      type="button"
      onClick={() => onZoom(url)}
      style={{
        border: '1px solid var(--border-subtle)',
        borderRadius: 14,
        overflow: 'hidden',
        padding: 0,
        background: 'color-mix(in srgb, var(--p-text) 5%, transparent)',
        cursor: 'pointer',
        width: '100%',
      }}
    >
      <img
        src={url}
        alt="رسید واریز"
        style={{ width: '100%', maxHeight: 220, objectFit: 'contain', display: 'block' }}
      />
    </button>
  )
}

export default function AdminManualCardsView() {
  const me = useApp((s) => s.me)
  const navigate = useNavigate()
  const toast = useUi((s) => s.toast)

  const [items, setItems] = useState<ManualCardPending[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [action, setAction] = useState<{ item: ManualCardPending; kind: 'approve' | 'reject' } | null>(null)
  const [zoomUrl, setZoomUrl] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setItems(await api.getAdminManualCards())
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (me && !me.isOwner) {
      navigate('/admin', { replace: true })
      return
    }
    void load()
  }, [me, navigate, load])

  if (!me?.isOwner) return null

  async function onConfirm() {
    if (!action || busy) return
    setBusy(true)
    try {
      if (action.kind === 'approve') {
        await api.approveManualCard(action.item.transactionId)
        toast('واریز تایید و کیف پول کاربر شارژ شد', 'success')
      } else {
        await api.rejectManualCard(action.item.transactionId)
        toast('درخواست رد شد', 'info')
      }
      setItems((prev) => prev.filter((x) => x.transactionId !== action.item.transactionId))
      setAction(null)
    } catch (e) {
      toast((e as Error).message, 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="screen">
      <PageTitle
        title="تایید کارت‌به‌کارت (فقط مالک)"
        subtitle={items.length ? `${fa(items.length)} رسید در انتظار` : 'بررسی رسیدهای واریز مستقیم'}
        back="/admin"
        trailing={
          <Button
            variant="glass"
            size="md"
            loading={loading}
            icon={<FIcon name="refresh" size={18} />}
            aria-label="بروزرسانی"
            onClick={load}
          />
        }
      />

      {loading && items.length === 0 ? (
        <div className="skeleton" style={{ height: 150 }} />
      ) : error && items.length === 0 ? (
        <div className="card empty-state">
          <FIcon name="error" size={40} style={{ color: 'var(--danger)' }} />
          <div className="empty-title">خطا در دریافت لیست</div>
          <div className="empty-desc">{error}</div>
          <div className="empty-actions">
            <Button variant="filled" size="md" onClick={load}>تلاش دوباره</Button>
          </div>
        </div>
      ) : items.length > 0 ? (
        <div className="card">
          {items.map((item) => (
            <div key={item.transactionId} className="row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <span className="num" style={{ fontSize: 16, fontWeight: 700, color: 'var(--p-link)' }}>
                  {toman(item.priceToman)}
                </span>
                <Tag tone="warning" dot>در انتظار تایید</Tag>
              </div>
              <div style={{ fontSize: 13, color: 'var(--p-hint)' }}>
                کاربر:{' '}
                <span className="ltr" style={{ color: 'var(--p-text)', fontWeight: 500 }}>
                  {item.buyerUsername ? `@${item.buyerUsername}` : item.buyerTelegramId}
                </span>{' '}
                (<span className="ltr num">{item.buyerTelegramId}</span>) ·{' '}
                <span className="num">{date(item.createdAt)} {timeOfDay(item.createdAt)}</span>
              </div>

              <ReceiptThumb txId={item.transactionId} onZoom={setZoomUrl} />

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <Button
                  variant="filled"
                  size="md"
                  icon={<FIcon name="check" size={16} />}
                  onClick={() => setAction({ item, kind: 'approve' })}
                >
                  تایید و شارژ
                </Button>
                <Button
                  variant="glass"
                  destructive
                  size="md"
                  icon={<FIcon name="error" size={16} />}
                  onClick={() => setAction({ item, kind: 'reject' })}
                >
                  رد درخواست
                </Button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="card empty-state">
          <div className="empty-title">رسید کارت‌به‌کارت در انتظاری نیست</div>
          <div className="empty-desc">برای فعال‌سازی یا تغییر شماره کارت، از بخش «تنظیمات ربات و درگاه‌ها» اقدام کن.</div>
        </div>
      )}

      <Sheet
        open={!!zoomUrl}
        onOpenChange={(o) => {
          if (!o) setZoomUrl(null)
        }}
        handle
        closeButton
        title="تصویر رسید واریز"
      >
        {zoomUrl && (
          <div className="sheet-content">
            <img
              src={zoomUrl}
              alt="رسید واریز"
              style={{ width: '100%', maxHeight: '72vh', objectFit: 'contain', borderRadius: 14 }}
            />
          </div>
        )}
      </Sheet>

      <ConfirmSheet
        open={!!action}
        onOpenChange={(o) => {
          if (!o) setAction(null)
        }}
        title={action?.kind === 'approve' ? 'تایید واریز کارت‌به‌کارت' : 'رد درخواست کارت‌به‌کارت'}
        description={
          action
            ? action.kind === 'approve'
              ? `مبلغ ${toman(action.item.priceToman)} به کیف پول کاربر اضافه می‌شه و پیام تایید براش ارسال می‌شه.`
              : `این درخواست به مبلغ ${toman(action.item.priceToman)} رد می‌شه و به کاربر اطلاع داده می‌شه.`
            : undefined
        }
        confirmLabel={action?.kind === 'approve' ? 'بله، تایید و شارژ' : 'بله، رد کن'}
        destructive={action?.kind === 'reject'}
        busy={busy}
        onConfirm={onConfirm}
      />
    </div>
  )
}
