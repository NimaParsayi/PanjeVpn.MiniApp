import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Button, Input, Sheet, Switch } from 'glisse'
import { api, type CardDeposit, type ManualCardDeposit, type StarsDeposit, type TonDeposit } from '@/api'
import { E } from '@/emoji/ids'
import { useApp } from '@/stores/app'
import { useUi } from '@/stores/ui'
import { haptic, openInvoice, openLink } from '@/telegram/webapp'
import { countdown, fa, shortAddress, toman } from '@/utils/format'
import { CopyCell } from './CopyCell'
import { FIcon } from './FIcon'
import { Tag } from './Tag'
import { TgEmoji } from './TgEmoji'
import { ToneIcon, type IconTone } from './ToneIcon'

type PayMethod = 'tetrapay' | 'card' | 'manual' | 'ton' | 'stars'
type Stage = 'choose' | 'pay' | 'completing'

interface GatewayOption {
  id: PayMethod
  title: string
  sub: string
  icon: string
  tone: IconTone
  emoji: string
  min: number
}

/**
 * SnappShop-style checkout sheet:
 * - Toggle "استفاده از موجودی کیف پول" with Glisse <Switch>
 * - Radio-selectable payment gateways with per-gateway minimum amounts
 * - Clear live breakdown & single primary Pay button
 * - Automatically completes the order the moment payment settles
 */
export function QuickTopUpSheet({
  open,
  onOpenChange,
  orderTitle,
  totalToman,
  onPaidAndReady,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  orderTitle: string
  totalToman: number
  onPaidAndReady: () => Promise<void>
}) {
  const me = useApp((s) => s.me)!
  const refreshMe = useApp((s) => s.refreshMe)
  const toast = useUi((s) => s.toast)

  const mins = me.minDeposits ?? { ton: 200_000, stars: 200_000, card: 200_000, tetraPay: 200_000, manualCard: 200_000 }
  const manualMin = mins.manualCard ?? 200_000

  const gateways = useMemo<GatewayOption[]>(() => {
    const list: GatewayOption[] = []
    if (me.tetraPayPayments) {
      list.push({
        id: 'tetrapay',
        title: me.cardPayments ? 'درگاه پرداخت ریالی (تتراپی)' : 'درگاه پرداخت ریالی',
        sub: 'شامل کارمزد ولی فوری',
        icon: 'coin',
        tone: 'success',
        emoji: E.coin,
        min: mins.tetraPay,
      })
    }
    if (me.cardPayments) {
      list.push({
        id: 'card',
        title: me.tetraPayPayments ? 'درگاه پرداخت ریالی (تون‌پیز)' : 'درگاه پرداخت ریالی',
        sub: 'شامل کارمزد ولی فوری',
        icon: 'coin',
        tone: 'primary',
        emoji: E.coin,
        min: mins.card,
      })
    }
    if (me.manualCardPayments) {
      list.push({
        id: 'manual',
        title: 'کارت به کارت',
        sub: 'بدون کارمزد ولی با کمی تاخیر احتمالی',
        icon: 'wallet',
        tone: 'primary',
        emoji: E.walletTopUp,
        min: manualMin,
      })
    }
    list.push({
      id: 'ton',
      title: 'رمزارز TON',
      sub: 'پرداخت با کیف پول تون‌کوین',
      icon: 'ton',
      tone: 'primary',
      emoji: E.ton,
      min: mins.ton,
    })
    list.push({
      id: 'stars',
      title: 'استارز تلگرام (Stars)',
      sub: 'پرداخت مستقیم داخل تلگرام',
      icon: 'star',
      tone: 'success',
      emoji: E.stars,
      min: mins.stars,
    })
    return list
  }, [me.tetraPayPayments, me.cardPayments, me.manualCardPayments, mins.tetraPay, mins.card, manualMin, mins.ton, mins.stars])

  const hasWallet = me.wallet > 0
  const [useWallet, setUseWallet] = useState(hasWallet)
  const [selected, setSelected] = useState<PayMethod>(gateways[0].id)
  const [stage, setStage] = useState<Stage>('choose')
  const [busy, setBusy] = useState(false)
  const [checking, setChecking] = useState(false)

  const [ton, setTon] = useState<TonDeposit | null>(null)
  const [stars, setStars] = useState<StarsDeposit | null>(null)
  const [card, setCard] = useState<CardDeposit | null>(null)
  const [manual, setManual] = useState<ManualCardDeposit | null>(null)
  const [manualRef, setManualRef] = useState('')
  const [manualSubmitted, setManualSubmitted] = useState(false)
  const [cardExpiresAt, setCardExpiresAt] = useState<number | null>(null)
  const [cardNote, setCardNote] = useState<string | null>(null)
  const [now, setNow] = useState(Date.now())

  const aliveRef = useRef(true)
  const manualCheckingRef = useRef(false)

  useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
    }
  }, [])

  useEffect(() => {
    if (!open) return
    const wantWallet = me.wallet > 0
    setUseWallet(wantWallet)
    const remaining = wantWallet ? Math.max(0, totalToman - me.wallet) : totalToman
    // Prefer a gateway whose minimum fits `remaining`, else lowest minimum
    const best =
      gateways.find((g) => remaining >= g.min) ??
      [...gateways].sort((a, b) => a.min - b.min)[0]
    setSelected(best.id)
    setStage('choose')
    setBusy(false)
    setChecking(false)
    setTon(null)
    setStars(null)
    setCard(null)
    setManual(null)
    setManualRef('')
    setManualSubmitted(false)
    setCardExpiresAt(null)
    setCardNote(null)
  }, [open, me.wallet, totalToman, gateways])

  useEffect(() => {
    if (!open || stage !== 'pay' || selected === 'stars') return
    setNow(Date.now())
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [open, stage, selected])

  const activeGw = gateways.find((g) => g.id === selected) ?? gateways[0]
  const walletUsed = useWallet ? Math.min(me.wallet, totalToman) : 0
  const rawPayable = Math.max(0, totalToman - walletUsed)
  const coveredByWallet = rawPayable === 0
  const chargeAmount = coveredByWallet ? 0 : Math.max(activeGw.min, rawPayable)
  const extraToWallet = Math.max(0, chargeAmount - rawPayable)

  const finishAndOrder = useCallback(async () => {
    if (!aliveRef.current) return
    setStage('completing')
    try {
      await refreshMe()
      if (!aliveRef.current) return
      await onPaidAndReady()
      if (aliveRef.current) onOpenChange(false)
    } catch (e) {
      if (aliveRef.current) {
        toast((e as Error).message, 'error')
        onOpenChange(false)
      }
    }
  }, [refreshMe, onPaidAndReady, onOpenChange, toast])

  const checkCard = useCallback(
    async (silent = false) => {
      if (!card) return
      if (silent && manualCheckingRef.current) return
      if (!silent) {
        manualCheckingRef.current = true
        setChecking(true)
      }
      try {
        const r = await api.checkDeposit(card.transactionId)
        if (!aliveRef.current) return
        if (r.paid) {
          await finishAndOrder()
        } else if (r.status === 'failed') {
          setCardNote(null)
          setCard(null)
          setStage('choose')
          toast(r.note || 'پرداخت لغو یا منقضی شد. دوباره انتخاب کن.', 'error')
        } else {
          setCardNote(r.note)
          if (!silent) toast(r.note || 'هنوز پرداخت تایید نشده، کمی صبر کن و دوباره بزن.', 'info')
        }
      } catch (e) {
        if (!silent && aliveRef.current) toast((e as Error).message, 'error')
      } finally {
        if (!silent) {
          manualCheckingRef.current = false
          if (aliveRef.current) setChecking(false)
        }
      }
    },
    [card, finishAndOrder, toast],
  )

  useEffect(() => {
    if (!open || stage !== 'pay' || !card) return
    const id = window.setInterval(() => {
      void checkCard(true)
    }, 10_000)
    return () => window.clearInterval(id)
  }, [open, stage, card, checkCard])

  async function onProceed() {
    if (busy) return
    haptic.tap()
    if (coveredByWallet) {
      await finishAndOrder()
      return
    }
    setBusy(true)
    setCardNote(null)
    try {
      if (selected === 'ton') {
        setTon(await api.startTonDeposit(chargeAmount))
      } else if (selected === 'stars') {
        setStars(await api.startStarsDeposit(chargeAmount))
      } else if (selected === 'card') {
        setCard(await api.startCardDeposit(chargeAmount))
        setCardExpiresAt(Date.now() + 30 * 60 * 1000)
      } else if (selected === 'manual') {
        setManual(await api.startManualCardDeposit(chargeAmount))
        setManualSubmitted(false)
        setManualRef('')
      } else {
        setCard(await api.startTetraPayDeposit(chargeAmount))
        setCardExpiresAt(Date.now() + 30 * 60 * 1000)
      }
      setStage('pay')
      void refreshMe().catch(() => {})
    } catch (e) {
      toast((e as Error).message, 'error')
    } finally {
      setBusy(false)
    }
  }

  async function submitManual() {
    if (!manual || checking) return
    setChecking(true)
    try {
      await api.submitManualCardReceipt(manual.transactionId, manualRef.trim())
      setManualSubmitted(true)
      toast('درخواستت برای تایید مالک ارسال شد!', 'success')
    } catch (e) {
      toast((e as Error).message, 'error')
    } finally {
      setChecking(false)
    }
  }

  async function checkManual() {
    if (!manual || checking) return
    setChecking(true)
    try {
      const r = await api.checkDeposit(manual.transactionId)
      if (!aliveRef.current) return
      if (r.paid) {
        await finishAndOrder()
      } else if (r.status === 'failed') {
        setManual(null)
        setManualSubmitted(false)
        setStage('choose')
        toast(r.note || 'درخواستت رد شد.', 'error')
      } else {
        toast(r.note || 'هنوز توسط مالک بررسی نشده؛ پس از تایید، ربات بهت پیام می‌ده.', 'info')
      }
    } catch (e) {
      toast((e as Error).message, 'error')
    } finally {
      if (aliveRef.current) setChecking(false)
    }
  }

  async function checkTon() {
    if (!ton || checking) return
    setChecking(true)
    try {
      const r = await api.checkDeposit(ton.transactionId)
      if (!aliveRef.current) return
      if (r.paid) {
        await finishAndOrder()
      } else {
        toast(r.note || 'تراکنش هنوز روی شبکه دیده نشده، یکی دو دقیقه دیگه دوباره بزن.', 'info')
      }
    } catch (e) {
      toast((e as Error).message, 'error')
    } finally {
      if (aliveRef.current) setChecking(false)
    }
  }

  async function payStars() {
    if (!stars || checking) return
    setChecking(true)
    try {
      const status = await openInvoice(stars.invoiceLink)
      if (!aliveRef.current) return
      if (status !== 'paid') {
        toast(status === 'cancelled' ? 'پرداخت لغو شد.' : 'پرداخت انجام نشد.', 'warning')
        return
      }
      for (let i = 0; i < 12; i++) {
        if (!aliveRef.current) return
        const r = await api.checkDeposit(stars.transactionId)
        if (r.paid) {
          await finishAndOrder()
          return
        }
        await new Promise((res) => window.setTimeout(res, 1000))
      }
      toast('پرداخت انجام شد؛ چند لحظه بعد موجودی به‌روز می‌شه.', 'info')
      void refreshMe().catch(() => {})
    } catch (e) {
      if (aliveRef.current) toast((e as Error).message, 'error')
    } finally {
      if (aliveRef.current) setChecking(false)
    }
  }

  const tonLeft = ton ? Math.max(0, new Date(ton.expiresAt).getTime() - now) : 0
  const tonExpired = !!ton && tonLeft <= 0
  const cardLeft = cardExpiresAt ? Math.max(0, cardExpiresAt - now) : 0
  const cardExpired = !!card && cardExpiresAt !== null && cardLeft <= 0

  const title =
    stage === 'completing'
      ? 'در حال تکمیل سفارش...'
      : stage === 'pay'
        ? activeGw.title
        : 'پرداخت و تکمیل سفارش'

  return (
    <Sheet
      open={open}
      onOpenChange={(o) => {
        if (stage !== 'completing') onOpenChange(o)
      }}
      handle
      closeButton={stage !== 'completing'}
      dismissible={stage !== 'completing'}
      title={title}
    >
      <div className="sheet-content">
        {/* STAGE 1: SnappShop-style checkout */}
        {stage === 'choose' && (
          <>
            {/* Wallet Toggle Card */}
            {hasWallet && (
              <div className="card">
                <div className="row">
                  <ToneIcon icon="wallet" tone="primary" size={38} emoji={E.wallet} />
                  <div className="row-body">
                    <span className="row-title" style={{ fontWeight: 600 }}>استفاده از موجودی کیف پول</span>
                    <span className="row-subtitle num">موجودی: {toman(me.wallet)}</span>
                  </div>
                  <Switch
                    checked={useWallet}
                    onCheckedChange={(v) => {
                      haptic.select()
                      setUseWallet(v)
                    }}
                    aria-label="استفاده از موجودی کیف پول"
                  />
                </div>
              </div>
            )}

            {/* Radio-selectable Payment Gateways */}
            {!coveredByWallet && (
              <div className="card">
                {gateways.map((gw) => {
                  const isSelected = selected === gw.id
                  const belowMin = rawPayable < gw.min
                  return (
                    <button
                      key={gw.id}
                      type="button"
                      className="row row-btn"
                      onClick={() => {
                        haptic.select()
                        setSelected(gw.id)
                      }}
                      style={{
                        background: isSelected
                          ? 'color-mix(in srgb, var(--p-button) 10%, transparent)'
                          : undefined,
                      }}
                    >
                      <ToneIcon icon={gw.icon} tone={gw.tone} size={38} emoji={gw.emoji} />
                      <div className="row-body">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <span className="row-title" style={{ fontWeight: isSelected ? 600 : 500 }}>
                            {gw.title}
                          </span>
                          {belowMin && (
                            <Tag tone="warning">
                              <span className="num">حداقل {toman(gw.min)}</span>
                            </Tag>
                          )}
                        </div>
                        <span className="row-subtitle">{gw.sub}</span>
                      </div>
                      <span
                        className="row-after"
                        style={{
                          width: 22,
                          height: 22,
                          borderRadius: '50%',
                          display: 'grid',
                          placeItems: 'center',
                          border: isSelected ? '0' : '2px solid var(--border-subtle)',
                          background: isSelected ? 'var(--p-button)' : 'transparent',
                          color: '#ffffff',
                        }}
                      >
                        {isSelected && <FIcon name="check" size={14} stroke={2.5} />}
                      </span>
                    </button>
                  )
                })}
              </div>
            )}

            {/* Clean Price Breakdown */}
            <div className="modal-summary">
              <div className="modal-kv"><span>سفارش</span><strong>{orderTitle}</strong></div>
              <div className="modal-kv"><span>مبلغ کل</span><strong className="num">{toman(totalToman)}</strong></div>
              {walletUsed > 0 && (
                <div className="modal-kv">
                  <span>کسر از کیف پول</span>
                  <strong className="num" style={{ color: 'var(--success)' }}>−{toman(walletUsed)}</strong>
                </div>
              )}
              <div className="modal-kv">
                <span>قابل پرداخت</span>
                <strong className="num" style={{ color: 'var(--p-link)', fontSize: 15.5 }}>
                  {coveredByWallet ? '۰ تومان (از کیف پول)' : toman(chargeAmount)}
                </strong>
              </div>
              {extraToWallet > 0 && (
                <div className="modal-kv">
                  <span>ذخیره در کیف پول (مابه‌التفاوت حداقل درگاه)</span>
                  <strong className="num" style={{ color: 'var(--success)' }}>+{toman(extraToWallet)}</strong>
                </div>
              )}
            </div>

            <Button
              variant="filled"
              size="lg"
              className="btn-full"
              loading={busy}
              onClick={() => void onProceed()}
            >
              {coveredByWallet ? 'پرداخت از کیف پول و تکمیل' : `پرداخت ${toman(chargeAmount)}`}
            </Button>
          </>
        )}

        {/* STAGE 2: TON */}
        {stage === 'pay' && selected === 'ton' && ton && (
          <>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <span style={{ fontSize: 13.5, fontWeight: 600 }}>حتماً کد Memo را وارد کن</span>
              <Tag tone={tonExpired ? 'danger' : 'warning'} dot>
                <span className="num">{tonExpired ? 'منقضی شده' : countdown(tonLeft)}</span>
              </Tag>
            </div>

            <div className="card">
              <CopyCell label="مبلغ دقیق (TON)" value={String(ton.priceTon)} display={`${ton.priceTon} TON`} ltr mono toastText="مبلغ TON کپی شد" />
              <CopyCell label="آدرس کیف پول" value={ton.walletAddress} display={shortAddress(ton.walletAddress)} ltr mono toastText="آدرس کپی شد" />
              <CopyCell label="کد Memo (الزامی)" value={ton.memo} ltr mono toastText="کد Memo کپی شد" />
            </div>

            <div className="sheet-actions">
              {tonExpired ? (
                <Button variant="filled" size="lg" className="btn-full" onClick={() => setStage('choose')}>
                  زمان تمام شد · تلاش دوباره
                </Button>
              ) : (
                <Button variant="filled" size="lg" className="btn-full" loading={checking} onClick={checkTon}>
                  پرداخت کردم، تکمیل سفارش
                </Button>
              )}
              <Button variant="glass" size="lg" className="btn-full" onClick={() => setStage('choose')}>
                تغییر روش پرداخت
              </Button>
            </div>
          </>
        )}

        {/* STAGE 2: Card / TetraPay */}
        {stage === 'pay' && (selected === 'card' || selected === 'tetrapay') && card && (
          <>
            <div className="modal-summary">
              <div className="modal-kv">
                <span>مبلغ دقیق واریز</span>
                <strong className="num" style={{ color: 'var(--p-link)' }}>{toman(card.payToman)}</strong>
              </div>
              <div className="modal-kv">
                <span>مهلت پرداخت</span>
                <Tag tone={cardExpired ? 'danger' : 'info'} dot>
                  <span className="num">{cardExpired ? 'منقضی شده' : countdown(cardLeft)}</span>
                </Tag>
              </div>
            </div>

            {cardNote && <p className="sheet-desc">{cardNote}</p>}

            <div className="sheet-actions">
              {cardExpired ? (
                <Button variant="filled" size="lg" className="btn-full" onClick={() => setStage('choose')}>
                  مهلت تمام شد · شروع دوباره
                </Button>
              ) : (
                <>
                  <Button
                    variant="filled"
                    size="lg"
                    className="btn-full"
                    icon={<FIcon name="link" size={18} />}
                    onClick={() => openLink(card.payUrl)}
                  >
                    رفتن به صفحه پرداخت
                  </Button>
                  {card.telegramUrl && (
                    <Button
                      variant="glass"
                      size="lg"
                      className="btn-full"
                      icon={<FIcon name="send" size={18} />}
                      onClick={() => openLink(card.telegramUrl!)}
                    >
                      پرداخت از طریق ربات تلگرام
                    </Button>
                  )}
                  <Button
                    variant="glass"
                    size="lg"
                    className="btn-full"
                    loading={checking}
                    onClick={() => void checkCard(false)}
                  >
                    پرداخت کردم، تکمیل سفارش
                  </Button>
                </>
              )}
              <Button variant="glass" size="lg" className="btn-full" onClick={() => setStage('choose')}>
                تغییر روش پرداخت
              </Button>
            </div>
          </>
        )}

        {/* STAGE 2: Manual Card-to-Card */}
        {stage === 'pay' && selected === 'manual' && manual && (
          <>
            <p className="sheet-desc">
              {manualSubmitted
                ? 'درخواستت برای تایید مالک ارسال شد. به‌محض تایید روی دکمه زیر بزن تا سفارش تکمیل بشه.'
                : 'بدون کارمزد ولی با کمی تاخیر احتمالی — مبلغ دقیق رو به کارت زیر واریز کن:'}
            </p>
            <div className="card">
              <CopyCell label="شماره کارت" value={manual.cardNumber} ltr mono toastText="شماره کارت کپی شد" />
              <div className="row">
                <div className="row-body"><span className="row-title">به نام</span></div>
                <span className="row-value">{manual.cardHolder}</span>
              </div>
              {manual.cardBank && (
                <div className="row">
                  <div className="row-body"><span className="row-title">بانک</span></div>
                  <span className="row-value">{manual.cardBank}</span>
                </div>
              )}
              <CopyCell label="مبلغ دقیق" value={String(manual.priceToman)} display={toman(manual.priceToman)} toastText="مبلغ کپی شد" />
            </div>

            {!manualSubmitted ? (
              <>
                <Input
                  size="lg"
                  className="ltr num"
                  value={manualRef}
                  onValueChange={setManualRef}
                  placeholder="۴ رقم آخر کارت یا کد پیگیری (اختیاری)"
                  maxLength={40}
                  clearable
                />
                <div className="sheet-actions">
                  <Button variant="filled" size="lg" className="btn-full" loading={checking} onClick={submitManual}>
                    واریز کردم، ارسال برای تایید مالک
                  </Button>
                  <Button variant="glass" size="lg" className="btn-full" onClick={() => setStage('choose')}>
                    تغییر روش پرداخت
                  </Button>
                </div>
              </>
            ) : (
              <div className="sheet-actions">
                <Button variant="filled" size="lg" className="btn-full" loading={checking} onClick={checkManual}>
                  بررسی تایید و تکمیل سفارش
                </Button>
                <Button variant="glass" size="lg" className="btn-full" onClick={() => onOpenChange(false)}>
                  بستن (بعداً اطلاع‌رسانی می‌شه)
                </Button>
              </div>
            )}
          </>
        )}

        {/* STAGE 2: Stars */}
        {stage === 'pay' && selected === 'stars' && stars && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, textAlign: 'center' }}>
            <TgEmoji id={E.stars} fallback="star" size={72} loop />
            <div className="num" style={{ fontSize: 20, fontWeight: 700 }}>{fa(stars.priceStars)} استارز تلگرام</div>
            <p className="sheet-desc num">
              معادل {toman(stars.priceToman)} — پس از پرداخت، سفارشت خودکار ثبت می‌شه.
            </p>
            <div className="sheet-actions" style={{ width: '100%' }}>
              <Button
                variant="filled"
                size="lg"
                className="btn-full"
                loading={checking}
                icon={<FIcon name="star" size={18} />}
                onClick={payStars}
              >
                پرداخت با Stars
              </Button>
              <Button variant="glass" size="lg" className="btn-full" onClick={() => setStage('choose')}>
                تغییر روش پرداخت
              </Button>
            </div>
          </div>
        )}

        {/* STAGE 3: Completing order */}
        {stage === 'completing' && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, paddingBlock: 20, textAlign: 'center' }}>
            <TgEmoji id={E.paid} fallback="checkCircle" size={72} />
            <div style={{ fontSize: 17, fontWeight: 700 }}>پرداخت تایید شد!</div>
            <p className="sheet-desc">در حال تکمیل نهایی سفارش {orderTitle}...</p>
          </div>
        )}
      </div>
    </Sheet>
  )
}
