import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Input, Sheet, Switch } from 'glisse'
import { api, type AdminTelegramStore, type TelegramOrder } from '@/api'
import { useApp } from '@/stores/app'
import { useUi } from '@/stores/ui'
import { asciiDigits, date, fa, timeOfDay, toman } from '@/utils/format'
import { ConfirmSheet } from '@/components/ConfirmSheet'
import { FIcon } from '@/components/FIcon'
import { PageTitle } from '@/components/PageTitle'
import { RtlSegmented } from '@/components/RtlSegmented'
import { Tag, type TagTone } from '@/components/Tag'

type OrderFilter = 'pending' | 'all'

const PRICE_KEYS: { key: string; label: string; field: keyof Pick<AdminTelegramStore, 'premium1mUsdt' | 'premium3mUsdt' | 'premium6mUsdt' | 'premium12mUsdt' | 'stars100Usdt'> }[] = [
  { key: 'tg.premium.1m.usdt', label: 'پرمیوم ۱ ماهه', field: 'premium1mUsdt' },
  { key: 'tg.premium.3m.usdt', label: 'پرمیوم ۳ ماهه', field: 'premium3mUsdt' },
  { key: 'tg.premium.6m.usdt', label: 'پرمیوم ۶ ماهه', field: 'premium6mUsdt' },
  { key: 'tg.premium.12m.usdt', label: 'پرمیوم ۱۲ ماهه', field: 'premium12mUsdt' },
  { key: 'tg.stars.100.usdt', label: 'هر ۱۰۰ استارز', field: 'stars100Usdt' },
]

const STATUS_META: Record<string, { label: string; tone: TagTone }> = {
  pending: { label: 'در انتظار', tone: 'warning' },
  completed: { label: 'انجام شد', tone: 'success' },
  rejected: { label: 'لغو شده', tone: 'danger' },
}

export default function AdminTelegramStoreView() {
  const me = useApp((s) => s.me)
  const refreshMe = useApp((s) => s.refreshMe)
  const navigate = useNavigate()
  const toast = useUi((s) => s.toast)

  const [store, setStore] = useState<AdminTelegramStore | null>(null)
  const [filter, setFilter] = useState<OrderFilter>('pending')
  const [orders, setOrders] = useState<TelegramOrder[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [editingPrice, setEditingPrice] = useState<{ key: string; label: string; val: string } | null>(null)
  const [savingPrice, setSavingPrice] = useState(false)

  const [actionOrder, setActionOrder] = useState<{ order: TelegramOrder; kind: 'complete' | 'reject' } | null>(null)
  const [actionBusy, setActionBusy] = useState(false)

  const loadStore = useCallback(async () => {
    setError(null)
    try {
      setStore(await api.getAdminTelegramStore())
    } catch (e) {
      setError((e as Error).message)
    }
  }, [])

  const loadOrders = useCallback(async (f: OrderFilter, p: number, append: boolean) => {
    setLoading(true)
    try {
      const res = await api.getAdminTelegramOrders(f === 'pending', p)
      setOrders((prev) => (append ? [...prev, ...res.items] : res.items))
      setTotal(res.total)
      setPage(res.page)
    } catch (e) {
      toast((e as Error).message, 'error')
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    if (me && !me.isAdmin) {
      navigate('/', { replace: true })
      return
    }
    void loadStore()
  }, [me, navigate, loadStore])

  useEffect(() => {
    if (me?.isAdmin) void loadOrders(filter, 1, false)
  }, [me, filter, loadOrders])

  if (!me?.isAdmin) return null

  async function onToggle(product: 'premium' | 'stars') {
    try {
      const r = await api.toggleAdminTelegramStore(product)
      setStore((s) =>
        s
          ? {
              ...s,
              premiumEnabled: product === 'premium' ? r.enabled : s.premiumEnabled,
              starsEnabled: product === 'stars' ? r.enabled : s.starsEnabled,
            }
          : s,
      )
      await refreshMe().catch(() => {})
      toast(
        `${product === 'premium' ? 'فروش پرمیوم' : 'فروش استارز'} ${r.enabled ? 'روشن' : 'خاموش'} شد`,
        'success',
      )
    } catch (e) {
      toast((e as Error).message, 'error')
    }
  }

  async function onSavePrice() {
    if (!editingPrice || savingPrice) return
    setSavingPrice(true)
    try {
      const clean = asciiDigits(editingPrice.val).trim()
      await api.setAdminSetting(editingPrice.key, clean)
      setEditingPrice(null)
      toast('قیمت ذخیره شد', 'success')
      await loadStore()
    } catch (e) {
      toast((e as Error).message, 'error')
    } finally {
      setSavingPrice(false)
    }
  }

  async function onOrderAction() {
    if (!actionOrder || actionBusy) return
    setActionBusy(true)
    try {
      const updated =
        actionOrder.kind === 'complete'
          ? await api.completeTelegramOrder(actionOrder.order.id)
          : await api.rejectTelegramOrder(actionOrder.order.id)
      setActionOrder(null)
      toast(
        actionOrder.kind === 'complete' ? 'سفارش تکمیل شد و به کاربر اطلاع داده شد' : 'سفارش لغو و مبلغ به کاربر برگشت داده شد',
        'success',
      )
      setOrders((prev) =>
        filter === 'pending'
          ? prev.filter((o) => o.id !== updated.id)
          : prev.map((o) => (o.id === updated.id ? updated : o)),
      )
      await loadStore()
    } catch (e) {
      toast((e as Error).message, 'error')
    } finally {
      setActionBusy(false)
    }
  }

  return (
    <div className="screen">
      <PageTitle
        title="پرمیوم و استارز تلگرام"
        subtitle="مدیریت فروش، تعرفه‌های تتری و سفارش‌ها"
        back="/admin"
        trailing={
          <Button
            variant="glass"
            size="md"
            loading={loading}
            icon={<FIcon name="refresh" size={18} />}
            aria-label="بروزرسانی"
            onClick={() => {
              void loadStore()
              void loadOrders(filter, 1, false)
            }}
          />
        }
      />

      {error && !store ? (
        <div className="card empty-state">
          <FIcon name="error" size={40} style={{ color: 'var(--danger)' }} />
          <div className="empty-title">خطا در دریافت اطلاعات</div>
          <div className="empty-desc">{error}</div>
          <div className="empty-actions">
            <Button variant="filled" size="md" onClick={loadStore}>تلاش دوباره</Button>
          </div>
        </div>
      ) : store ? (
        <>
          {/* Toggles */}
          <section className="section">
            <div className="section-head">
              <span>وضعیت فروش</span>
              {store.tetherRate && <Tag tone="info"><span className="num">تتر {toman(store.tetherRate)}</span></Tag>}
            </div>
            <div className="card">
              <div className="row">
                <div className="row-body">
                  <span className="row-title">فروش تلگرام پرمیوم</span>
                  <span className="row-subtitle">نمایش در ربات و مینی‌اپ</span>
                </div>
                <Switch
                  checked={store.premiumEnabled}
                  onCheckedChange={() => void onToggle('premium')}
                  aria-label="فروش تلگرام پرمیوم"
                />
              </div>
              <div className="row">
                <div className="row-body">
                  <span className="row-title">فروش تلگرام استارز</span>
                  <span className="row-subtitle">نمایش در ربات و مینی‌اپ</span>
                </div>
                <Switch
                  checked={store.starsEnabled}
                  onCheckedChange={() => void onToggle('stars')}
                  aria-label="فروش تلگرام استارز"
                />
              </div>
            </div>
          </section>

          {/* Prices */}
          <section className="section">
            <div className="section-head"><span>تعرفه‌های تتری (USDT)</span></div>
            <div className="card">
              {PRICE_KEYS.map((item) => {
                const usdt = store[item.field]
                const irr = usdt && store.tetherRate ? Math.ceil((usdt * store.tetherRate) / 1000) * 1000 : null
                return (
                  <button
                    key={item.key}
                    type="button"
                    className="row row-btn"
                    onClick={() =>
                      setEditingPrice({
                        key: item.key,
                        label: item.label,
                        val: usdt ? String(usdt) : '',
                      })
                    }
                  >
                    <div className="row-body">
                      <span className="row-title">{item.label}</span>
                      <span className="row-subtitle num">
                        {irr ? `حدود ${toman(irr)}` : 'غیرفعال (بدون قیمت)'}
                      </span>
                    </div>
                    <span className="row-after">
                      <Tag tone={usdt ? 'success' : 'neutral'}>
                        <span className="ltr num">{usdt ? `$${usdt}` : 'خالی'}</span>
                      </Tag>
                      <FIcon name="chevronEnd" size={16} />
                    </span>
                  </button>
                )
              })}
            </div>
          </section>

          {/* Orders Queue */}
          <section className="section">
            <div className="section-head">
              <span>سفارش‌های کاربران</span>
              {store.pendingCount > 0 && <Tag tone="warning" dot>{fa(store.pendingCount)} در انتظار</Tag>}
            </div>

            <RtlSegmented
              size="md"
              value={filter}
              onValueChange={(v) => setFilter(v as OrderFilter)}
              items={[
                { value: 'pending', label: 'در انتظار انجام' },
                { value: 'all', label: 'همه سفارش‌ها' },
              ]}
            />

            {loading && orders.length === 0 ? (
              <div className="skeleton" style={{ height: 140 }} />
            ) : orders.length > 0 ? (
              <>
                <div className="card">
                  {orders.map((o) => {
                    const st = STATUS_META[o.status] ?? STATUS_META.pending
                    return (
                      <div key={o.id} className="row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 10 }}>
                        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
                          <div className="row-body">
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                              <span className="row-title" style={{ fontWeight: 600 }}>{o.title}</span>
                              <Tag tone={st.tone} dot>{st.label}</Tag>
                            </div>
                            <span className="row-subtitle">
                              مقصد: <span className="ltr">@{o.targetUsername}</span> · خریدار:{' '}
                              <span className="ltr">{o.buyerUsername ? `@${o.buyerUsername}` : o.buyerTelegramId}</span>
                            </span>
                            <span className="row-desc num">
                              کد <span className="ltr mono">#{o.code}</span> · {date(o.createdAt)} {timeOfDay(o.createdAt)} ·{' '}
                              {toman(o.priceToman)} (<span className="ltr">${o.priceUsdt}</span>)
                            </span>
                          </div>
                        </div>

                        {o.status === 'pending' && (
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                            <Button
                              variant="filled"
                              size="md"
                              icon={<FIcon name="check" size={16} />}
                              onClick={() => setActionOrder({ order: o, kind: 'complete' })}
                            >
                              تایید انجام
                            </Button>
                            <Button
                              variant="glass"
                              destructive
                              size="md"
                              icon={<FIcon name="error" size={16} />}
                              onClick={() => setActionOrder({ order: o, kind: 'reject' })}
                            >
                              رد و برگشت وجه
                            </Button>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>

                {orders.length < total && (
                  <Button
                    variant="glass"
                    size="lg"
                    className="btn-full"
                    loading={loading}
                    onClick={() => void loadOrders(filter, page + 1, true)}
                  >
                    نمایش بیشتر ({fa(total - orders.length)} مورد دیگر)
                  </Button>
                )}
              </>
            ) : (
              <div className="card empty-state">
                <div className="empty-title">
                  {filter === 'pending' ? 'سفارش در انتظاری نیست' : 'هنوز سفارشی ثبت نشده'}
                </div>
              </div>
            )}
          </section>
        </>
      ) : (
        <div className="skeleton" style={{ height: 220 }} />
      )}

      {/* Price Edit Sheet */}
      <Sheet
        open={!!editingPrice}
        onOpenChange={(o) => {
          if (!o) setEditingPrice(null)
        }}
        handle
        closeButton
        title={editingPrice ? `قیمت ${editingPrice.label} (USDT)` : 'تنظیم قیمت'}
      >
        {editingPrice && (
          <div className="sheet-content">
            <p className="sheet-desc">قیمت را به تتر (مثلاً 4.5) وارد کن. خالی گذاشتن باعث غیرفعال شدن این بسته می‌شه.</p>
            <Input
              size="lg"
              inputMode="decimal"
              className="ltr num"
              placeholder="مثلاً 4.5"
              value={editingPrice.val}
              onValueChange={(v) => setEditingPrice((p) => (p ? { ...p, val: v } : null))}
              clearable
            />
            <Button
              variant="filled"
              size="lg"
              className="btn-full"
              loading={savingPrice}
              onClick={onSavePrice}
            >
              ذخیره قیمت
            </Button>
          </div>
        )}
      </Sheet>

      {/* Complete / Reject Confirm Sheet */}
      <ConfirmSheet
        open={!!actionOrder}
        onOpenChange={(o) => {
          if (!o) setActionOrder(null)
        }}
        title={actionOrder?.kind === 'complete' ? 'تایید تکمیل سفارش' : 'رد سفارش و بازگشت وجه'}
        description={
          actionOrder
            ? actionOrder.kind === 'complete'
              ? `سفارش ${actionOrder.order.title} برای @${actionOrder.order.targetUsername} به عنوان «انجام شد» ثبت می‌شه و پیام تایید به کاربر ارسال می‌شه.`
              : `سفارش لغو می‌شه و مبلغ ${toman(actionOrder.order.priceToman)} به کیف پول کاربر برمی‌گرده.`
            : undefined
        }
        confirmLabel={actionOrder?.kind === 'complete' ? 'بله، انجام شد' : 'رد و برگشت وجه'}
        destructive={actionOrder?.kind === 'reject'}
        busy={actionBusy}
        onConfirm={onOrderAction}
      />
    </div>
  )
}
