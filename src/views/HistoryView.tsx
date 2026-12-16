import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Button } from 'glisse'
import { api, type HistoryEntry, type HistoryKind } from '@/api'
import { E } from '@/emoji/ids'
import { useApp } from '@/stores/app'
import { dayLabel, fa, timeOfDay, toman } from '@/utils/format'
import { PageTitle } from '@/components/PageTitle'
import { RtlSegmented } from '@/components/RtlSegmented'
import { Tag } from '@/components/Tag'
import { TgEmoji } from '@/components/TgEmoji'
import { ToneIcon, type IconTone } from '@/components/ToneIcon'

type Filter = 'all' | 'in' | 'out'

const META: Record<HistoryKind, { title: string; icon: string; tone: IconTone; emoji?: string }> = {
  deposit_ton: { title: 'شارژ با TON', icon: 'ton', tone: 'success', emoji: E.ton },
  deposit_stars: { title: 'شارژ با استارز', icon: 'star', tone: 'success', emoji: E.stars },
  deposit_card: { title: 'شارژ ریالی', icon: 'coin', tone: 'success', emoji: E.coin },
  admin_charge: { title: 'شارژ توسط ادمین', icon: 'sparkle', tone: 'success', emoji: E.walletTopUp },
  deposit: { title: 'شارژ کیف پول', icon: 'wallet', tone: 'success', emoji: E.walletTopUp },
  purchase: { title: 'خرید سرویس', icon: 'cart', tone: 'primary', emoji: E.buy },
  extend: { title: 'تمدید سرویس', icon: 'refresh', tone: 'primary', emoji: E.services },
  gift_sent: { title: 'ساخت هدیه', icon: 'gift', tone: 'danger', emoji: E.gift },
  gift_received: { title: 'دریافت هدیه', icon: 'gift', tone: 'success', emoji: E.gift },
  trial: { title: 'تست رایگان', icon: 'sparkle', tone: 'primary', emoji: E.rocket },
  tg_premium: { title: 'خرید پرمیوم تلگرام', icon: 'sparkle', tone: 'primary', emoji: E.rocket },
  tg_stars: { title: 'خرید استارز تلگرام', icon: 'star', tone: 'primary', emoji: E.stars },
  refund_tg: { title: 'بازگشت وجه سفارش تلگرام', icon: 'refresh', tone: 'success', emoji: E.walletTopUp },
  other: { title: 'تراکنش', icon: 'coin', tone: 'neutral' },
}

export default function HistoryView() {
  const me = useApp((s) => s.me)!
  const refreshMe = useApp((s) => s.refreshMe)

  const [filter, setFilter] = useState<Filter>('all')
  const [items, setItems] = useState<HistoryEntry[]>([])
  const [total, setTotal] = useState(0)
  const [totalIn, setTotalIn] = useState(0)
  const [totalOut, setTotalOut] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [loaded, setLoaded] = useState(false)
  const seqRef = useRef(0)

  const fetchPage = useCallback(async (f: Filter, p: number, append: boolean) => {
    const req = ++seqRef.current
    setLoading(true)
    try {
      const res = await api.getHistory(f, p)
      if (req !== seqRef.current) return
      setItems((prev) => (append ? [...prev, ...res.items] : res.items))
      setTotal(res.total)
      setTotalIn(res.totalIn)
      setTotalOut(res.totalOut)
      setPage(res.page)
      setLoaded(true)
    } finally {
      if (req === seqRef.current) setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refreshMe().catch(() => {})
  }, [refreshMe])

  useEffect(() => {
    void fetchPage(filter, 1, false)
  }, [filter, fetchPage])

  const grouped = useMemo(() => {
    const map = new Map<string, HistoryEntry[]>()
    for (const item of items) {
      const label = dayLabel(item.at)
      const list = map.get(label) ?? []
      list.push(item)
      map.set(label, list)
    }
    return Array.from(map.entries())
  }, [items])

  const hasMore = items.length < total
  const hasEstimated = items.some((i) => i.estimated)

  return (
    <div className="screen">
      <PageTitle title="تاریخچه تراکنش‌ها" subtitle="شارژها، خریدها و هدیه‌ها" back="/wallet" />

      {/* 3-Column Summary */}
      <div
        className="card card-pad"
        style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 10, textAlign: 'center' }}
      >
        <div>
          <div style={{ fontSize: 11.5, color: 'var(--p-hint)' }}>کل واریزی</div>
          <div className="num" style={{ fontSize: 14, fontWeight: 700, color: 'var(--success)', marginTop: 2 }}>
            {fa(totalIn)}
          </div>
        </div>
        <div>
          <div style={{ fontSize: 11.5, color: 'var(--p-hint)' }}>کل برداشت</div>
          <div className="num" style={{ fontSize: 14, fontWeight: 700, color: 'var(--danger)', marginTop: 2 }}>
            {fa(totalOut)}
          </div>
        </div>
        <div>
          <div style={{ fontSize: 11.5, color: 'var(--p-hint)' }}>موجودی فعلی</div>
          <div className="num" style={{ fontSize: 14, fontWeight: 700, color: 'var(--p-text)', marginTop: 2 }}>
            {fa(me.wallet)}
          </div>
        </div>
      </div>

      {/* Filter SegmentedControl */}
      <RtlSegmented
        size="lg"
        value={filter}
        onValueChange={(v) => setFilter(v as Filter)}
        items={[
          { value: 'all', label: 'همه' },
          { value: 'in', label: 'واریزی‌ها' },
          { value: 'out', label: 'برداشت‌ها' },
        ]}
      />

      {!loaded && loading ? (
        <div className="skeleton" style={{ height: 180 }} />
      ) : grouped.length > 0 ? (
        <>
          {grouped.map(([day, list]) => (
            <section key={day} className="section">
              <div className="section-head"><span>{day}</span></div>
              <div className="card">
                {list.map((e) => {
                  const m = META[e.kind] ?? META.other
                  const positive = e.amount > 0
                  const free = e.amount === 0
                  return (
                    <div key={e.id} className="row">
                      <ToneIcon icon={m.icon} tone={m.tone} size={40} emoji={m.emoji} />
                      <div className="row-body">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <span className="row-title">{m.title}</span>
                          {e.status === 'pending' && <Tag tone="warning">در انتظار</Tag>}
                          {e.estimated && <Tag tone="neutral">تقریبی</Tag>}
                        </div>
                        {e.subject && <span className="row-subtitle ltr">{e.subject}</span>}
                      </div>
                      <div style={{ textAlign: 'end', flex: 'none' }}>
                        <div
                          className="ltr num"
                          style={{
                            fontSize: 14,
                            fontWeight: 700,
                            color: free ? 'var(--p-hint)' : positive ? 'var(--success)' : 'var(--p-text)',
                          }}
                        >
                          {free ? 'رایگان' : `${positive ? '+' : '−'}${fa(Math.abs(e.amount))}`}
                        </div>
                        <div className="num" style={{ fontSize: 11.5, color: 'var(--p-hint)' }}>
                          {timeOfDay(e.at)}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </section>
          ))}

          {hasEstimated && (
            <div className="section-foot">
              موارد «تقریبی» از سوابق قدیمی‌تر بازسازی شده‌اند و ممکن است مبلغ یا زمان آن‌ها دقیق نباشد.
            </div>
          )}

          {hasMore && (
            <Button
              variant="glass"
              size="lg"
              className="btn-full"
              loading={loading}
              onClick={() => void fetchPage(filter, page + 1, true)}
            >
              نمایش بیشتر ({toman(0).slice(-5) ? `${fa(total - items.length)} مورد دیگر` : ''})
            </Button>
          )}
        </>
      ) : (
        <div className="card empty-state">
          <TgEmoji id={E.receipt} fallback="clock" size={88} />
          <div className="empty-title">تراکنشی ثبت نشده</div>
          <div className="empty-desc">با اولین شارژ یا خرید سرویس، تاریخچه اینجا نمایش داده می‌شه.</div>
        </div>
      )}
    </div>
  )
}
