import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Button, Input } from 'glisse'
import { api, type PromoPreview } from '@/api'
import { useApp } from '@/stores/app'
import { useUi } from '@/stores/ui'
import { celebrate } from '@/utils/confetti'
import { fa, toman } from '@/utils/format'
import { isUnlimited, pricePerGb, totalPrice } from '@/utils/pricing'
import { ConfirmSheet } from '@/components/ConfirmSheet'
import { FIcon } from '@/components/FIcon'
import { OrderPicker } from '@/components/OrderPicker'
import { PageTitle } from '@/components/PageTitle'
import { PromoInput } from '@/components/PromoInput'
import { QuickTopUpSheet } from '@/components/QuickTopUpSheet'
import { ToneIcon } from '@/components/ToneIcon'

const NAME_RE = /^[A-Za-z0-9_]{3,24}$/

function randomSuffix() {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789'
  let out = ''
  for (let i = 0; i < 5; i++) out += chars[Math.floor(Math.random() * chars.length)]
  return out
}

export default function ConfigureView() {
  const { planId } = useParams<{ planId: string }>()
  const navigate = useNavigate()
  const me = useApp((s) => s.me)!
  const plan = useApp((s) => (planId ? s.planById(planId) : undefined))
  const refreshMe = useApp((s) => s.refreshMe)
  const refreshServices = useApp((s) => s.refreshServices)
  const refreshPlans = useApp((s) => s.refreshPlans)
  const toast = useUi((s) => s.toast)

  const [name, setName] = useState(randomSuffix)
  const [size, setSize] = useState(plan?.minSize || 1)
  const [daysIndex, setDaysIndex] = useState(0)
  const [confirming, setConfirming] = useState(false)
  const [promo, setPromo] = useState<PromoPreview | null>(null)
  const [paying, setPaying] = useState(false)
  const [trialConfirm, setTrialConfirm] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!plan) {
      navigate('/buy', { replace: true })
      return
    }
    setSize(plan.minSize)
    setDaysIndex(0)
  }, [plan, navigate])

  const prefix = me.resellerTitle || String(me.telegramId)
  const nameValid = NAME_RE.test(name.trim())

  const unlimited = plan ? isUnlimited(plan) : false
  const days = plan ? plan.days[daysIndex] ?? plan.days[0] : 0
  const baseTotal = useMemo(() => (plan ? totalPrice(plan, size, daysIndex) : 0), [plan, size, daysIndex])
  const total = promo ? promo.finalAmount : baseTotal
  const perGb = useMemo(() => (plan ? pricePerGb(plan, daysIndex) : 0), [plan, daysIndex])
  const short = me.wallet < total

  if (!plan) return null

  async function onCreate() {
    if (!plan || busy) return
    setBusy(true)
    try {
      const created = await api.createService({
        planId: plan.id,
        size: unlimited ? 0 : size,
        daysIndex,
        name: name.trim(),
        promoCode: promo?.slug ?? null,
      })
      setConfirming(false)
      await Promise.all([refreshMe(), refreshServices()])
      celebrate()
      navigate(`/services/${created.id}?created=1`, { replace: true })
    } catch (e) {
      toast((e as Error).message, 'error')
    } finally {
      setBusy(false)
    }
  }

  async function onClaimTrial() {
    if (!plan || busy) return
    setBusy(true)
    try {
      const created = await api.claimTrial(plan.id)
      setTrialConfirm(false)
      await Promise.all([refreshServices(), refreshPlans()])
      celebrate()
      navigate(`/services/${created.id}?created=1&trial=1`, { replace: true })
    } catch (e) {
      toast((e as Error).message, 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="screen with-action-bar">
      <PageTitle
        title={plan.name}
        subtitle={plan.description || 'تنظیمات سرویس جدید'}
        back="/buy"
        lead={<ToneIcon icon={plan.icon} tone={plan.tone} size={44} emoji={plan.emojiId} />}
      />

      {/* Free Trial Banner */}
      {plan.trial?.status === 'available' && (
        <div className="banner banner--success">
          <span className="banner-icon" style={{ color: 'var(--success)' }}>
            <FIcon name="sparkle" size={20} />
          </span>
          <div className="banner-body">
            <div className="banner-title">تست رایگان برای این پلن فعاله</div>
            <div className="banner-desc">
              می‌تونی قبل از خرید، یک سرویس {fa(plan.trial.gb)} گیگابایتی {fa(plan.trial.days)} روزه رایگان بگیری.
            </div>
            <div className="banner-actions">
              <Button variant="filled" size="sm" onClick={() => setTrialConfirm(true)}>
                دریافت تست رایگان
              </Button>
            </div>
          </div>
        </div>
      )}

      {plan.trial?.status === 'claimed' && (
        <div className="banner">
          <span className="banner-icon" style={{ color: 'var(--p-hint)' }}>
            <FIcon name="info" size={18} />
          </span>
          <div className="banner-body">
            <div className="banner-desc">قبلاً تست رایگان این پلن رو دریافت کردی.</div>
          </div>
        </div>
      )}

      {/* Config Name */}
      <section className="section">
        <div className="section-head">
          <span>نام کانفیگ</span>
          <span className="ltr" style={{ fontSize: 12 }}>
            {prefix}-{name.trim() || 'name'}
          </span>
        </div>
        <div className="card">
          <div className="field">
            <Input
              size="lg"
              value={name}
              onValueChange={(v) => setName(v.replace(/[^A-Za-z0-9_]/g, ''))}
              placeholder="مثلاً phone1"
              maxLength={24}
              className="ltr"
              clearable
            />
            {!nameValid ? (
              <span className="field-error">۳ تا ۲۴ کاراکتر انگلیسی، عدد یا _ وارد کن.</span>
            ) : (
              <span className="field-hint">نام نهایی کانفیگت: <span className="ltr mono">{prefix}-{name.trim()}</span></span>
            )}
          </div>
        </div>
      </section>

      {/* Size & Days Picker */}
      <OrderPicker
        plan={plan}
        size={size}
        daysIndex={daysIndex}
        onSizeChange={setSize}
        onDaysChange={setDaysIndex}
      />

      {/* Order Summary */}
      <section className="section">
        <div className="section-head">
          <span>خلاصه سفارش</span>
        </div>
        <div className="card">
          <div className="row">
            <div className="row-body"><span className="row-title">پلن</span></div>
            <span className="row-value">{plan.name}</span>
          </div>
          <div className="row">
            <div className="row-body"><span className="row-title">حجم</span></div>
            <span className="row-value num">{unlimited ? 'نامحدود' : `${fa(size)} گیگابایت`}</span>
          </div>
          <div className="row">
            <div className="row-body"><span className="row-title">مدت</span></div>
            <span className="row-value num">{fa(days)} روز</span>
          </div>
          {!unlimited && (
            <div className="row">
              <div className="row-body"><span className="row-title">قیمت هر گیگ</span></div>
              <span className="row-value num">{toman(perGb)}</span>
            </div>
          )}
          <div className="row">
            <div className="row-body"><span className="row-title">مبلغ سفارش</span></div>
            <span className="row-value num" style={{ fontSize: 15.5 }}>
              {promo ? (
                <>
                  <s style={{ color: 'var(--p-hint)', marginInlineEnd: 6, fontSize: 13 }}>{toman(baseTotal)}</s>
                  {toman(total)}
                </>
              ) : (
                toman(total)
              )}
            </span>
          </div>
          <div style={{ padding: '10px 14px', borderTop: '1px solid var(--p-sep)' }}>
            <PromoInput target="purchase" amountToman={baseTotal} applied={promo} onChange={setPromo} />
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
                <span className="row-subtitle">قابل پرداخت ترکیبی با کیف پول یا پرداخت مستقیم</span>
              </div>
              <span className="row-value num" style={{ color: 'var(--p-link)', fontSize: 16 }}>
                {toman(total - me.wallet)}
              </span>
            </div>
          )}
        </div>
      </section>

      {/* Sticky Bottom CTA */}
      <div className="action-bar">
        <div className="action-bar-inner">
          <Button
            variant="filled"
            size="lg"
            className="btn-full"
            disabled={!nameValid || busy}
            onClick={() => (short ? setPaying(true) : setConfirming(true))}
          >
            {short
              ? `ادامه و پرداخت · ${toman(total - me.wallet)}`
              : `خرید سرویس · ${toman(total)}`}
          </Button>
        </div>
      </div>

      {/* In-Place Combined / Direct Payment Sheet */}
      <QuickTopUpSheet
        open={paying}
        onOpenChange={setPaying}
        orderTitle={`${plan.name} (${unlimited ? 'نامحدود' : `${fa(size)} گیگ`} · ${fa(days)} روز)`}
        totalToman={total}
        onPaidAndReady={onCreate}
      />

      {/* Purchase Confirmation Sheet */}
      <ConfirmSheet
        open={confirming}
        onOpenChange={setConfirming}
        title="تایید خرید سرویس"
        description={`مبلغ ${toman(total)} از کیف پولت کسر می‌شه و کانفیگ بلافاصله ساخته می‌شه.`}
        confirmLabel="تایید و ساخت"
        busy={busy}
        onConfirm={onCreate}
      >
        <div className="modal-summary">
          <div className="modal-kv"><span>نام کانفیگ</span><strong className="ltr">{prefix}-{name.trim()}</strong></div>
          <div className="modal-kv"><span>حجم</span><strong className="num">{unlimited ? 'نامحدود' : `${fa(size)} گیگ`}</strong></div>
          <div className="modal-kv"><span>مدت</span><strong className="num">{fa(days)} روز</strong></div>
        </div>
      </ConfirmSheet>

      {/* Trial Confirmation Sheet */}
      <ConfirmSheet
        open={trialConfirm}
        onOpenChange={setTrialConfirm}
        title="دریافت سرویس تست رایگان"
        description={
          plan.trial
            ? `یک سرویس تست ${fa(plan.trial.gb)} گیگابایتی برای ${fa(plan.trial.days)} روز بدون هزینه برات ساخته می‌شه.`
            : undefined
        }
        confirmLabel="ساخت تست رایگان"
        busy={busy}
        onConfirm={onClaimTrial}
      />
    </div>
  )
}
