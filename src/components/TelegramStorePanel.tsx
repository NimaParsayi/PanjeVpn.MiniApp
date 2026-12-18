import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Input, Sheet } from 'glisse'
import {
  api,
  type PremiumCatalog,
  type StarsCatalog,
  type TelegramOrder,
  type TelegramProductKind,
} from '@/api'
import { E } from '@/emoji/ids'
import { useApp } from '@/stores/app'
import { useUi } from '@/stores/ui'
import { haptic } from '@/telegram/webapp'
import { celebrate } from '@/utils/confetti'
import { asciiDigits, fa, faDigits, toman } from '@/utils/format'
import { ConfirmSheet } from './ConfirmSheet'
import { FIcon } from './FIcon'
import { QuickTopUpSheet } from './QuickTopUpSheet'
import { Tag } from './Tag'
import { TgEmoji } from './TgEmoji'

const USERNAME_RE = /^[A-Za-z][A-Za-z0-9_]{3,31}$/

function normalizeUsername(raw: string) {
  return raw
    .trim()
    .replace(/^https?:\/\/t\.me\//i, '')
    .replace(/^t\.me\//i, '')
    .replace(/^@/, '')
    .replace(/\/$/, '')
}

export function TelegramStorePanel({ kind }: { kind: TelegramProductKind }) {
  const me = useApp((s) => s.me)!
  const refreshMe = useApp((s) => s.refreshMe)
  const toast = useUi((s) => s.toast)
  const navigate = useNavigate()

  const [premCatalog, setPremCatalog] = useState<PremiumCatalog | null>(null)
  const [starsCatalog, setStarsCatalog] = useState<StarsCatalog | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [selectedMonths, setSelectedMonths] = useState<number>(3)
  const [selectedStars, setSelectedStars] = useState<number>(100)
  const [customStars, setCustomStars] = useState('')
  const [username, setUsername] = useState(me.username ? `@${me.username}` : '')

  const [confirming, setConfirming] = useState(false)
  const [paying, setPaying] = useState(false)
  const [busy, setBusy] = useState(false)
  const [createdOrder, setCreatedOrder] = useState<TelegramOrder | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      if (kind === 'premium') {
        const pCat = await api.getPremiumCatalog()
        setPremCatalog(pCat)
        if (pCat.packages.length > 0 && !pCat.packages.some((x) => x.months === selectedMonths)) {
          setSelectedMonths(pCat.packages[0].months)
        }
      } else {
        setStarsCatalog(await api.getStarsCatalog())
      }
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [kind, selectedMonths])

  useEffect(() => {
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind])

  const cleanUser = normalizeUsername(username)
  const userValid = USERNAME_RE.test(cleanUser)
  const parsedCustomStars = customStars ? Number(asciiDigits(customStars).replace(/[^\d]/g, '')) : null
  const finalStars = parsedCustomStars ?? selectedStars

  const selection = useMemo(() => {
    if (kind === 'premium') {
      const pkg = premCatalog?.packages.find((p) => p.months === selectedMonths)
      if (!pkg) return null
      return {
        quantity: pkg.months,
        title: `پرمیوم تلگرام ${fa(pkg.months)} ماهه`,
        priceUsdt: pkg.priceUsdt,
        priceToman: pkg.priceToman,
        valid: true,
        rate: premCatalog?.tetherRate ?? 0,
      }
    }
    if (!starsCatalog) return null
    const valid =
      Number.isFinite(finalStars) &&
      finalStars >= starsCatalog.minStars &&
      finalStars <= starsCatalog.maxStars
    const priceUsdt = valid ? Math.round(((starsCatalog.per100Usdt * finalStars) / 100) * 10000) / 10000 : 0
    const priceToman = valid ? Math.ceil((priceUsdt * starsCatalog.tetherRate) / 1000) * 1000 : 0
    return {
      quantity: finalStars,
      title: `${fa(finalStars)} استارز تلگرام`,
      priceUsdt,
      priceToman,
      valid,
      rate: starsCatalog.tetherRate,
    }
  }, [kind, premCatalog, selectedMonths, starsCatalog, finalStars])

  const short = !!selection && selection.valid && me.wallet < selection.priceToman
  const formReady = !!selection && selection.valid && userValid && !busy

  async function onSubmitOrder() {
    if (!selection || !formReady) return
    setBusy(true)
    try {
      const order = await api.createTelegramOrder({
        productType: kind,
        quantity: selection.quantity,
        targetUsername: cleanUser,
      })
      setConfirming(false)
      setCreatedOrder(order)
      await refreshMe()
      celebrate()
    } catch (e) {
      toast((e as Error).message, 'error')
    } finally {
      setBusy(false)
    }
  }

  const catalogReady = kind === 'premium' ? !!premCatalog : !!starsCatalog

  if (loading && !catalogReady) {
    return (
      <>
        <div className="skeleton" style={{ height: 140 }} />
        <div className="skeleton" style={{ height: 110 }} />
      </>
    )
  }

  if (error && !catalogReady) {
    return (
      <div className="card empty-state">
        <FIcon name="error" size={40} style={{ color: 'var(--danger)' }} />
        <div className="empty-title">دریافت تعرفه‌ها ناموفق بود</div>
        <div className="empty-desc">{error}</div>
        <div className="empty-actions">
          <Button variant="filled" size="md" onClick={load}>تلاش دوباره</Button>
        </div>
      </div>
    )
  }

  return (
    <>
      <div className="banner banner--info">
        <span className="banner-icon" style={{ color: 'var(--p-button)' }}>
          <TgEmoji id={kind === 'premium' ? E.premium : E.stars} fallback="star" size={26} />
        </span>
        <div className="banner-body">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <span className="banner-title">تحویل سریع زیر ۳ ساعت</span>
            {selection && selection.rate > 0 && (
              <Tag tone="info"><span className="num">تتر {toman(selection.rate)}</span></Tag>
            )}
          </div>
          <div className="banner-desc">
            بدون نیاز به رمز یا لاگین؛ مستقیم روی یوزرنیم تلگرام فعال می‌شه.
          </div>
        </div>
      </div>

      {kind === 'premium' && premCatalog && (
        <section className="section">
          <div className="section-head"><span>مدت اشتراک را انتخاب کن</span></div>
          <div className="chip-grid">
            {premCatalog.packages.map((p) => {
              const active = selectedMonths === p.months
              return (
                <button
                  key={p.months}
                  type="button"
                  className="card row-btn"
                  onClick={() => {
                    haptic.select()
                    setSelectedMonths(p.months)
                  }}
                  style={{
                    padding: 15,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'flex-start',
                    gap: 5,
                    cursor: 'pointer',
                    textAlign: 'start',
                    borderColor: active ? 'var(--p-button)' : undefined,
                    boxShadow: active
                      ? '0 0 0 2px color-mix(in srgb, var(--p-button) 30%, transparent), var(--card-shadow)'
                      : undefined,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                    <span className="num" style={{ fontSize: 16, fontWeight: 700 }}>{fa(p.months)} ماهه</span>
                    {active && <FIcon name="checkCircle" size={18} style={{ color: 'var(--p-button)' }} />}
                  </div>
                  <span className="num" style={{ fontSize: 14.5, fontWeight: 700, color: 'var(--p-link)' }}>
                    {toman(p.priceToman)}
                  </span>
                  <span className="ltr num" style={{ fontSize: 12, color: 'var(--p-hint)' }}>
                    ${p.priceUsdt} USDT
                  </span>
                </button>
              )
            })}
          </div>
        </section>
      )}

      {kind === 'stars' && starsCatalog && (
        <>
          <section className="section">
            <div className="section-head">
              <span>تعداد استارز را انتخاب کن</span>
              <span className="ltr num" style={{ fontSize: 12 }}>100★ = ${starsCatalog.per100Usdt}</span>
            </div>
            <div className="chip-grid">
              {starsCatalog.packages.map((p) => {
                const active = !customStars && selectedStars === p.amount
                return (
                  <button
                    key={p.amount}
                    type="button"
                    className="card row-btn"
                    onClick={() => {
                      haptic.select()
                      setCustomStars('')
                      setSelectedStars(p.amount)
                    }}
                    style={{
                      padding: 14,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'flex-start',
                      gap: 4,
                      cursor: 'pointer',
                      textAlign: 'start',
                      borderColor: active ? 'var(--p-button)' : undefined,
                      boxShadow: active
                        ? '0 0 0 2px color-mix(in srgb, var(--p-button) 30%, transparent), var(--card-shadow)'
                        : undefined,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                      <span className="num" style={{ fontSize: 15, fontWeight: 700 }}>★ {fa(p.amount)}</span>
                      {active && <FIcon name="checkCircle" size={17} style={{ color: 'var(--p-button)' }} />}
                    </div>
                    <span className="num" style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--p-link)' }}>
                      {toman(p.priceToman)}
                    </span>
                  </button>
                )
              })}
            </div>
          </section>

          <section className="section">
            <div className="section-head"><span>یا تعداد دلخواه استارز</span></div>
            <div className="card">
              <div className="field">
                <Input
                  size="lg"
                  inputMode="numeric"
                  className="ltr num"
                  value={customStars}
                  onValueChange={(v) => setCustomStars(faDigits(asciiDigits(v).replace(/[^\d]/g, '').slice(0, 6)))}
                  placeholder={`${fa(starsCatalog.minStars)} تا ${fa(starsCatalog.maxStars)}`}
                  clearable
                />
                {selection && !selection.valid ? (
                  <span className="field-error num">
                    تعداد باید بین {fa(starsCatalog.minStars)} تا {fa(starsCatalog.maxStars)} استارز باشه.
                  </span>
                ) : customStars && selection ? (
                  <span className="field-hint num">
                    مبلغ: {toman(selection.priceToman)} (<span className="ltr">${selection.priceUsdt}</span>)
                  </span>
                ) : null}
              </div>
            </div>
          </section>
        </>
      )}

      {/* Target Username */}
      <section className="section">
        <div className="section-head">
          <span>اکانت مقصد (یوزرنیم تلگرام)</span>
          {me.username && (
            <button
              type="button"
              onClick={() => {
                haptic.tap()
                setUsername(`@${me.username}`)
              }}
              style={{
                border: 0,
                background: 'none',
                color: 'var(--p-link)',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                padding: 0,
              }}
            >
              اکانت خودم (<span className="ltr">@{me.username}</span>)
            </button>
          )}
        </div>
        <div className="card">
          <div className="field">
            <Input
              size="lg"
              className="ltr"
              value={username}
              onValueChange={setUsername}
              placeholder="@username"
              clearable
            />
            {username && !userValid ? (
              <span className="field-error">
                یوزرنیم معتبر نیست (باید با حرف انگلیسی شروع بشه و ۴ تا ۳۲ کاراکتر باشه).
              </span>
            ) : (
              <span className="field-hint">
                می‌تونی برای خودت یا دوستت سفارش بدی (مثال: <span className="ltr">@username</span>).
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Summary & CTA inside flow (above tabbar) */}
      {selection && selection.valid && (
        <section className="section">
          <div className="section-head"><span>خلاصه سفارش</span></div>
          <div className="card">
            <div className="row">
              <div className="row-body"><span className="row-title">محصول</span></div>
              <span className="row-value">{selection.title}</span>
            </div>
            <div className="row">
              <div className="row-body"><span className="row-title">اکانت مقصد</span></div>
              <span className="row-value ltr">{userValid ? `@${cleanUser}` : '—'}</span>
            </div>
            <div className="row">
              <div className="row-body"><span className="row-title">مبلغ سفارش</span></div>
              <span className="row-value num" style={{ fontSize: 15.5 }}>{toman(selection.priceToman)}</span>
            </div>
            <div className="row">
              <div className="row-body"><span className="row-title">موجودی کیف پول</span></div>
              <span className="row-value num" style={{ color: short ? 'var(--p-hint)' : 'var(--success)' }}>
                {toman(me.wallet)}
              </span>
            </div>
            {short && (
              <div className="row">
                <div className="row-body">
                  <span className="row-title">مابقی جهت پرداخت</span>
                  <span className="row-subtitle">قابل پرداخت ترکیبی یا مستقیم</span>
                </div>
                <span className="row-value num" style={{ color: 'var(--p-link)', fontSize: 16 }}>
                  {toman(selection.priceToman - me.wallet)}
                </span>
              </div>
            )}
          </div>
        </section>
      )}

      <Button
        variant="filled"
        size="lg"
        className="btn-full"
        disabled={!formReady}
        onClick={() => (short ? setPaying(true) : setConfirming(true))}
      >
        {short && selection?.valid
          ? `ادامه و پرداخت · ${toman(selection.priceToman - me.wallet)}`
          : `ثبت سفارش ${selection?.valid ? `· ${toman(selection.priceToman)}` : ''}`}
      </Button>

      {selection && selection.valid && (
        <QuickTopUpSheet
          open={paying}
          onOpenChange={setPaying}
          orderTitle={`${selection.title} (@${cleanUser})`}
          totalToman={selection.priceToman}
          onPaidAndReady={onSubmitOrder}
        />
      )}

      <ConfirmSheet
        open={confirming}
        onOpenChange={setConfirming}
        title="تایید ثبت سفارش"
        description={
          selection
            ? `مبلغ ${toman(selection.priceToman)} از کیف پولت کسر می‌شه و سفارش برای فعال‌سازی ارسال می‌شه.`
            : undefined
        }
        confirmLabel="تایید و پرداخت"
        busy={busy}
        onConfirm={onSubmitOrder}
      >
        {selection && (
          <div className="modal-summary">
            <div className="modal-kv"><span>محصول</span><strong>{selection.title}</strong></div>
            <div className="modal-kv"><span>اکانت مقصد</span><strong className="ltr">@{cleanUser}</strong></div>
            <div className="modal-kv"><span>زمان تحویل</span><strong>زیر ۳ ساعت</strong></div>
          </div>
        )}
      </ConfirmSheet>

      <Sheet
        open={!!createdOrder}
        onOpenChange={(o) => {
          if (!o) setCreatedOrder(null)
        }}
        handle
        closeButton
        title="سفارش ثبت شد!"
      >
        {createdOrder && (
          <div className="sheet-content">
            <div className="banner banner--success">
              <span className="banner-icon" style={{ color: 'var(--success)' }}>
                <FIcon name="checkCircle" size={20} />
              </span>
              <div className="banner-body">
                <div className="banner-title">{createdOrder.title}</div>
                <div className="banner-desc">
                  سفارشت ثبت شد و به‌محض فعال‌سازی (معمولاً زیر ۳ ساعت) از طریق ربات بهت اطلاع داده می‌شه.
                </div>
              </div>
            </div>
            <div className="modal-summary">
              <div className="modal-kv"><span>کد پیگیری</span><strong className="ltr mono">#{createdOrder.code}</strong></div>
              <div className="modal-kv"><span>اکانت مقصد</span><strong className="ltr">@{createdOrder.targetUsername}</strong></div>
              <div className="modal-kv"><span>مبلغ</span><strong className="num">{toman(createdOrder.priceToman)}</strong></div>
            </div>
            <div className="sheet-actions">
              <Button
                variant="filled"
                size="lg"
                className="btn-full"
                onClick={() => {
                  setCreatedOrder(null)
                  navigate('/services?tab=telegram')
                }}
              >
                مشاهده وضعیت سفارش
              </Button>
              <Button variant="glass" size="lg" className="btn-full" onClick={() => setCreatedOrder(null)}>
                بستن
              </Button>
            </div>
          </div>
        )}
      </Sheet>
    </>
  )
}
