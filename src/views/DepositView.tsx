import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Button, Input } from 'glisse'
import { api, type CardDeposit, type ManualCardDeposit, type PromoPreview, type StarsDeposit, type TonDeposit } from '@/api'
import { E } from '@/emoji/ids'
import { useApp } from '@/stores/app'
import { useUi } from '@/stores/ui'
import { haptic, openInvoice, openLink } from '@/telegram/webapp'
import { celebrate } from '@/utils/confetti'
import { asciiDigits, compactToman, countdown, fa, faDigits, shortAddress, toman } from '@/utils/format'
import { CopyCell } from '@/components/CopyCell'
import { FIcon } from '@/components/FIcon'
import { PageTitle } from '@/components/PageTitle'
import { PromoInput } from '@/components/PromoInput'
import { ReceiptPicker } from '@/components/ReceiptPicker'
import { Tag } from '@/components/Tag'
import { TgEmoji } from '@/components/TgEmoji'

type Method = 'ton' | 'stars' | 'card' | 'tetrapay' | 'manual'
type Step = 'amount' | 'pay' | 'done'

const PRESETS = [50_000, 100_000, 200_000, 300_000, 500_000, 1_000_000, 1_500_000, 2_000_000]

const TITLES: Record<Method, { title: string; subtitle: string }> = {
  ton: { title: 'شارژ با TON', subtitle: 'پرداخت با تون‌کوین و تایید خودکار' },
  stars: { title: 'شارژ با استارز', subtitle: 'پرداخت مستقیم با Telegram Stars' },
  card: { title: 'درگاه پرداخت ریالی', subtitle: 'شامل کارمزد ولی فوری' },
  tetrapay: { title: 'درگاه پرداخت ریالی', subtitle: 'شامل کارمزد ولی فوری' },
  manual: { title: 'کارت به کارت', subtitle: 'بدون کارمزد ولی با کمی تاخیر احتمالی' },
}

export default function DepositView() {
  const { method: rawMethod } = useParams<{ method: string }>()
  const method: Method =
    rawMethod === 'ton' || rawMethod === 'stars' || rawMethod === 'card' || rawMethod === 'tetrapay' || rawMethod === 'manual'
      ? rawMethod
      : 'ton'

  const navigate = useNavigate()
  const me = useApp((s) => s.me)!
  const refreshMe = useApp((s) => s.refreshMe)
  const toast = useUi((s) => s.toast)

  const [step, setStep] = useState<Step>('amount')
  const [amount, setAmount] = useState(300_000)
  const [custom, setCustom] = useState('')
  const [busy, setBusy] = useState(false)
  const [promo, setPromo] = useState<PromoPreview | null>(null)
  const [checking, setChecking] = useState(false)

  const [ton, setTon] = useState<TonDeposit | null>(null)
  const [stars, setStars] = useState<StarsDeposit | null>(null)
  const [card, setCard] = useState<CardDeposit | null>(null)
  const [manual, setManual] = useState<ManualCardDeposit | null>(null)
  const [manualFile, setManualFile] = useState<File | null>(null)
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

  // Reset state whenever payment method changes
  useEffect(() => {
    setStep('amount')
    setTon(null)
    setStars(null)
    setCard(null)
    setManual(null)
    setManualFile(null)
    setManualSubmitted(false)
    setCardExpiresAt(null)
    setCardNote(null)
    setChecking(false)
    setBusy(false)
  }, [method])

  // Countdown tick while on pay step for TON / Card / TetraPay
  useEffect(() => {
    if (step !== 'pay') return
    if (method === 'stars') return
    setNow(Date.now())
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [step, method])

  const minAmount =
    method === 'ton'
      ? (me.minDeposits?.ton ?? 200_000)
      : method === 'stars'
        ? (me.minDeposits?.stars ?? 200_000)
        : method === 'card'
          ? (me.minDeposits?.card ?? 200_000)
          : method === 'manual'
            ? (me.minDeposits?.manualCard ?? 200_000)
            : (me.minDeposits?.tetraPay ?? 200_000)
  const visiblePresets = PRESETS.filter((p) => p >= minAmount)
  const parsedCustom = custom ? Number(asciiDigits(custom).replace(/[^\d]/g, '')) : null
  const finalAmount = parsedCustom ?? Math.max(minAmount, amount)
  const amountValid = Number.isFinite(finalAmount) && finalAmount >= minAmount

  const finishPaid = useCallback(async () => {
    if (!aliveRef.current) return
    await refreshMe()
    if (!aliveRef.current) return
    setStep('done')
    celebrate()
  }, [refreshMe])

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
          await finishPaid()
        } else if (r.status === 'failed') {
          setCardNote(null)
          setCard(null)
          setStep('amount')
          toast(r.note || 'پرداخت لغو یا منقضی شد. دوباره شروع کن.', 'error')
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
    [card, finishPaid, toast],
  )

  // Background 10s polling for Card / TetraPay while on pay step
  useEffect(() => {
    if (step !== 'pay' || !card) return
    const id = window.setInterval(() => {
      void checkCard(true)
    }, 10_000)
    return () => window.clearInterval(id)
  }, [step, card, checkCard])

  async function startDeposit() {
    if (!amountValid || busy) return
    setBusy(true)
    setCardNote(null)
    try {
      const slug = promo?.slug ?? null
      if (method === 'ton') {
        const res = await api.startTonDeposit(finalAmount, slug)
        setTon(res)
      } else if (method === 'stars') {
        const res = await api.startStarsDeposit(finalAmount, slug)
        setStars(res)
      } else if (method === 'card') {
        const res = await api.startCardDeposit(finalAmount, slug)
        setCard(res)
        setCardExpiresAt(Date.now() + 30 * 60 * 1000)
      } else if (method === 'manual') {
        const res = await api.startManualCardDeposit(finalAmount, slug)
        setManual(res)
        setManualSubmitted(false)
        setManualFile(null)
      } else {
        const res = await api.startTetraPayDeposit(finalAmount, slug)
        setCard(res)
        setCardExpiresAt(Date.now() + 30 * 60 * 1000)
      }
      setStep('pay')
      void refreshMe().catch(() => {})
    } catch (e) {
      toast((e as Error).message, 'error')
    } finally {
      setBusy(false)
    }
  }

  async function submitManual() {
    if (!manual || !manualFile || checking) return
    setChecking(true)
    try {
      await api.submitManualCardReceipt(manual.transactionId, manualFile)
      setManualSubmitted(true)
      toast('رسیدت برای تایید مالک ارسال شد!', 'success')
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
        await finishPaid()
      } else if (r.status === 'failed') {
        setManual(null)
        setManualSubmitted(false)
        setStep('amount')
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
        await finishPaid()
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
          await finishPaid()
          return
        }
        await new Promise((res) => window.setTimeout(res, 1000))
      }
      toast('پرداخت انجام شد؛ موجودی تا لحظاتی دیگه به‌روز می‌شه.', 'info')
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

  const meta = TITLES[method]

  return (
    <div className={`screen ${step === 'amount' ? 'with-action-bar' : ''}`}>
      <PageTitle title={meta.title} subtitle={meta.subtitle} back="/wallet" />

      {/* STEP 1: Choose Amount */}
      {step === 'amount' && (
        <>
          {(method === 'card' || method === 'tetrapay') && (
            <div className="banner banner--info">
              <span className="banner-icon" style={{ color: 'var(--p-button)' }}>
                <FIcon name="flash" size={20} />
              </span>
              <div className="banner-body">
                <div className="banner-title">درگاه پرداخت ریالی</div>
                <div className="banner-desc">شامل کارمزد ولی فوری — بلافاصله پس از پرداخت، کیف پولت شارژ می‌شه.</div>
              </div>
            </div>
          )}
          {method === 'manual' && (
            <div className="banner banner--success">
              <span className="banner-icon" style={{ color: 'var(--success)' }}>
                <FIcon name="wallet" size={20} />
              </span>
              <div className="banner-body">
                <div className="banner-title">کارت به کارت مستقیم</div>
                <div className="banner-desc">بدون کارمزد ولی با کمی تاخیر احتمالی — واریز پس از تایید مالک به حسابت اضافه می‌شه.</div>
              </div>
            </div>
          )}

          <section className="section">
            <div className="section-head"><span>مبلغ شارژ را انتخاب کن</span></div>
            <div className="chip-grid">
              {visiblePresets.map((p) => {
                const selected = !custom && finalAmount === p
                return (
                  <Button
                    key={p}
                    variant={selected ? 'filled' : 'glass'}
                    size="lg"
                    className="btn-pill"
                    style={{ width: '100%', justifyContent: 'center' }}
                    onClick={() => {
                      haptic.select()
                      setCustom('')
                      setAmount(p)
                    }}
                  >
                    <span className="num">{compactToman(p)} تومان</span>
                  </Button>
                )
              })}
            </div>
          </section>

          <section className="section">
            <div className="section-head"><span>یا مبلغ دلخواه (تومان)</span></div>
            <div className="card">
              <div className="field">
                <Input
                  size="lg"
                  inputMode="numeric"
                  className="ltr num"
                  value={custom}
                  onValueChange={(v) => setCustom(faDigits(asciiDigits(v).replace(/[^\d]/g, '')))}
                  placeholder="مثلاً ۳۵۰٬۰۰۰"
                  clearable
                />
                {!amountValid ? (
                  <span className="field-error num">حداقل مبلغ شارژ برای این درگاه {toman(minAmount)} است.</span>
                ) : (
                  <span className="field-hint num">مبلغ انتخابی: {toman(finalAmount)}</span>
                )}
              </div>
            </div>
          </section>

          <section className="section">
            <div className="section-head"><span>کد تخفیف / هدیه (اختیاری)</span></div>
            <div className="card" style={{ padding: 14 }}>
              <PromoInput target="deposit" amountToman={finalAmount} applied={promo} onChange={setPromo} />
            </div>
          </section>

          <div className="action-bar">
            <div className="action-bar-inner">
              <Button
                variant="filled"
                size="lg"
                className="btn-full"
                disabled={!amountValid || busy}
                loading={busy}
                onClick={startDeposit}
              >
                ادامه · {amountValid ? toman(promo ? promo.finalAmount : finalAmount) : 'مبلغ نامعتبر'}
              </Button>
            </div>
          </div>
        </>
      )}

      {/* STEP 2: TON Pay */}
      {step === 'pay' && method === 'ton' && ton && (
        <>
          <div className="banner banner--warning">
            <span className="banner-icon" style={{ color: 'var(--warning)' }}>
              <FIcon name="warning" size={20} />
            </span>
            <div className="banner-body">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <span className="banner-title">حتماً Memo رو وارد کن!</span>
                <Tag tone={tonExpired ? 'danger' : 'warning'} dot>
                  <span className="num">{tonExpired ? 'منقضی شده' : countdown(tonLeft)}</span>
                </Tag>
              </div>
              <div className="banner-desc">
                بدون وارد کردن Memo (کامنت تراکنش)، واریزت به‌صورت خودکار شناسایی نمی‌شه.
              </div>
            </div>
          </div>

          <section className="section">
            <div className="section-head"><span>اطلاعات واریز TON</span></div>
            <div className="card">
              <CopyCell
                label="مبلغ دقیق (TON)"
                value={String(ton.priceTon)}
                display={`${ton.priceTon} TON`}
                ltr
                mono
                toastText="مبلغ TON کپی شد"
              />
              <CopyCell
                label="آدرس کیف پول مقصد"
                value={ton.walletAddress}
                display={shortAddress(ton.walletAddress)}
                ltr
                mono
                toastText="آدرس کیف پول کپی شد"
              />
              <CopyCell
                label="کد Memo (الزامی)"
                value={ton.memo}
                ltr
                mono
                toastText="کد Memo کپی شد"
              />
            </div>
          </section>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {tonExpired ? (
              <Button variant="filled" size="lg" className="btn-full" onClick={() => setStep('amount')}>
                زمان تمام شد · شروع دوباره
              </Button>
            ) : (
              <Button
                variant="filled"
                size="lg"
                className="btn-full"
                loading={checking}
                onClick={checkTon}
              >
                پرداخت کردم، بررسی کن
              </Button>
            )}
          </div>
        </>
      )}

      {/* STEP 2: Card / TetraPay */}
      {step === 'pay' && (method === 'card' || method === 'tetrapay') && card && (
        <>
          <div className="banner banner--info">
            <span className="banner-icon" style={{ color: 'var(--p-button)' }}>
              <FIcon name="coin" size={20} />
            </span>
            <div className="banner-body">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <span className="banner-title">مبلغ قابل پرداخت</span>
                <Tag tone={cardExpired ? 'danger' : 'info'} dot>
                  <span className="num">{cardExpired ? 'منقضی شده' : countdown(cardLeft)}</span>
                </Tag>
              </div>
              <div className="banner-desc num">
                دقیقاً <strong>{toman(card.payToman)}</strong> پرداخت کن (موجودی شارژشده: {toman(card.priceToman)}). پس از پرداخت، حساب تو به‌صورت خودکار شارژ می‌شه.
              </div>
            </div>
          </div>

          {cardNote && (
            <div className="banner banner--warning">
              <span className="banner-icon" style={{ color: 'var(--warning)' }}>
                <FIcon name="info" size={18} />
              </span>
              <div className="banner-body">
                <div className="banner-desc">{cardNote}</div>
              </div>
            </div>
          )}

          <div className="card card-pad" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {cardExpired ? (
              <Button variant="filled" size="lg" className="btn-full" onClick={() => setStep('amount')}>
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
                  پرداخت کردم، بررسی کن
                </Button>
              </>
            )}
          </div>
        </>
      )}

      {/* STEP 2: Manual Card-to-Card (Owner Approval) */}
      {step === 'pay' && method === 'manual' && manual && (
        <>
          <div className={`banner ${manualSubmitted ? 'banner--warning' : 'banner--success'}`}>
            <span className="banner-icon" style={{ color: manualSubmitted ? 'var(--warning)' : 'var(--success)' }}>
              <FIcon name={manualSubmitted ? 'clock' : 'wallet'} size={20} />
            </span>
            <div className="banner-body">
              <div className="banner-title">
                {manualSubmitted ? 'در انتظار تایید مالک' : 'کارت به کارت (بدون کارمزد)'}
              </div>
              <div className="banner-desc">
                {manualSubmitted
                  ? 'درخواستت برای مالک ارسال شد. به‌محض تایید، موجودی کیف پولت شارژ می‌شه و از طریق ربات بهت اطلاع می‌دیم.'
                  : 'بدون کارمزد ولی با کمی تاخیر احتمالی. مبلغ دقیق رو به کارت زیر واریز کن و دکمه «واریز کردم» رو بزن.'}
              </div>
            </div>
          </div>

          <section className="section">
            <div className="section-head"><span>اطلاعات کارت مقصد</span></div>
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
              <CopyCell
                label="مبلغ دقیق واریز"
                value={String(manual.payToman ?? manual.priceToman)}
                display={toman(manual.payToman ?? manual.priceToman)}
                toastText="مبلغ کپی شد"
              />
            </div>
          </section>

          {!manualSubmitted ? (
            <>
              <ReceiptPicker file={manualFile} onChange={setManualFile} />
              <Button
                variant="filled"
                size="lg"
                className="btn-full"
                disabled={!manualFile || checking}
                loading={checking}
                onClick={submitManual}
              >
                ارسال رسید برای تایید مالک
              </Button>
            </>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <Button variant="filled" size="lg" className="btn-full" loading={checking} onClick={checkManual}>
                بررسی وضعیت تایید
              </Button>
              <Button variant="glass" size="lg" className="btn-full" onClick={() => navigate('/wallet')}>
                بازگشت به پروفایل
              </Button>
            </div>
          )}
        </>
      )}

      {/* STEP 2: Telegram Stars */}
      {step === 'pay' && method === 'stars' && stars && (
        <div className="card empty-state">
          <TgEmoji id={E.stars} fallback="star" size={88} loop />
          <div className="empty-title num">{fa(stars.priceStars)} استارز تلگرام</div>
          <div className="empty-desc num">معادل {toman(stars.priceToman)} شارژ کیف پول</div>
          <div className="empty-actions" style={{ width: '100%', marginTop: 12 }}>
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
          </div>
        </div>
      )}

      {/* STEP 3: Done */}
      {step === 'done' && (
        <div className="card empty-state">
          <TgEmoji id={E.paid} fallback="checkCircle" size={96} />
          <div className="empty-title">کیف پولت شارژ شد!</div>
          <div className="empty-desc num">
            مبلغ {toman(finalAmount)} به حسابت اضافه شد. موجودی فعلی: <strong>{toman(me.wallet)}</strong>
          </div>
          <div className="empty-actions" style={{ width: '100%', marginTop: 12 }}>
            <Button variant="filled" size="lg" className="btn-full" onClick={() => navigate('/buy')}>
              خرید سرویس
            </Button>
            <Button variant="glass" size="lg" className="btn-full" onClick={() => navigate('/wallet')}>
              بازگشت به کیف پول
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
