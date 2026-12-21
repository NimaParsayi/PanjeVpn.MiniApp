import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Button } from 'glisse'
import { api, type PromoPreview, type UserService } from '@/api'
import { useApp } from '@/stores/app'
import { useUi } from '@/stores/ui'
import { celebrate } from '@/utils/confetti'
import { fa, faDecimal, toman } from '@/utils/format'
import { pricePerGb, totalPrice } from '@/utils/pricing'
import { ConfirmSheet } from '@/components/ConfirmSheet'
import { FIcon } from '@/components/FIcon'
import { OrderPicker } from '@/components/OrderPicker'
import { PageTitle } from '@/components/PageTitle'
import { PromoInput } from '@/components/PromoInput'
import { QuickTopUpSheet } from '@/components/QuickTopUpSheet'

export default function ExtendView() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const me = useApp((s) => s.me)!
  const planById = useApp((s) => s.planById)
  const refreshMe = useApp((s) => s.refreshMe)
  const refreshServices = useApp((s) => s.refreshServices)
  const toast = useUi((s) => s.toast)

  const [service, setService] = useState<UserService | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [size, setSize] = useState(10)
  const [daysIndex, setDaysIndex] = useState(0)
  const [confirming, setConfirming] = useState(false)
  const [promo, setPromo] = useState<PromoPreview | null>(null)
  const [paying, setPaying] = useState(false)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    if (!id) return
    setLoading(true)
    setError(null)
    try {
      const s = await api.getService(id)
      const p = planById(s.planId)
      if (!p || s.totalGb === 0) {
        navigate(`/services/${id}`, { replace: true })
        return
      }
      setService(s)
      setSize(p.minSize)
      setDaysIndex(0)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [id, planById, navigate])

  useEffect(() => {
    void load()
  }, [load])

  const plan = service ? planById(service.planId) : undefined
  const days = plan ? plan.days[daysIndex] ?? plan.days[0] : 0
  const baseTotal = useMemo(() => (plan ? totalPrice(plan, size, daysIndex) : 0), [plan, size, daysIndex])
  const total = promo ? promo.finalAmount : baseTotal
  const perGb = useMemo(() => (plan ? pricePerGb(plan, daysIndex) : 0), [plan, daysIndex])
  const short = me.wallet < total

  async function onExtend() {
    if (!service || busy) return
    setBusy(true)
    try {
      await api.extendService({ serviceId: service.id, size, daysIndex, promoCode: promo?.slug ?? null })
      setConfirming(false)
      await Promise.all([refreshMe(), refreshServices()])
      celebrate()
      toast('سرویس با موفقیت تمدید شد!', 'success')
      navigate(`/services/${service.id}`, { replace: true })
    } catch (e) {
      toast((e as Error).message, 'error')
    } finally {
      setBusy(false)
    }
  }

  if (loading && !service) {
    return (
      <div className="screen">
        <PageTitle title="تمدید سرویس" back={`/services/${id}`} />
        <div className="skeleton" style={{ height: 140 }} />
        <div className="skeleton" style={{ height: 180 }} />
      </div>
    )
  }

  if (error || !service || !plan) {
    return (
      <div className="screen">
        <PageTitle title="تمدید سرویس" back="/services" />
        <div className="card empty-state">
          <FIcon name="error" size={44} style={{ color: 'var(--danger)' }} />
          <div className="empty-title">اطلاعات سرویس دریافت نشد</div>
          <div className="empty-desc">{error || 'سرویس پیدا نشد.'}</div>
          <div className="empty-actions">
            <Button variant="filled" size="md" onClick={load}>
              تلاش دوباره
            </Button>
          </div>
        </div>
      </div>
    )
  }

  const newTotalGb = service.totalGb + size

  return (
    <div className="screen with-action-bar">
      <PageTitle
        title="تمدید سرویس"
        subtitle={`${service.name} · حجم فعلی ${faDecimal(service.totalGb)} گیگ`}
        back={`/services/${service.id}`}
      />

      <div className="banner banner--info">
        <span className="banner-icon" style={{ color: 'var(--p-button)' }}>
          <FIcon name="info" size={20} />
        </span>
        <div className="banner-body">
          <div className="banner-title">نحوه محاسبه تمدید</div>
          <div className="banner-desc">
            حجم جدید به حجم فعلی اضافه می‌شه، اما مدت زمان انتخاب‌شده از همین لحظه محاسبه می‌شه.
          </div>
        </div>
      </div>

      <OrderPicker
        plan={plan}
        size={size}
        daysIndex={daysIndex}
        onSizeChange={setSize}
        onDaysChange={setDaysIndex}
      />

      <section className="section">
        <div className="section-head"><span>خلاصه تمدید</span></div>
        <div className="card">
          <div className="row">
            <div className="row-body"><span className="row-title">حجم کل پس از تمدید</span></div>
            <span className="row-value num">{faDecimal(newTotalGb)} گیگابایت</span>
          </div>
          <div className="row">
            <div className="row-body"><span className="row-title">مدت جدید از امروز</span></div>
            <span className="row-value num">{fa(days)} روز</span>
          </div>
          <div className="row">
            <div className="row-body"><span className="row-title">قیمت هر گیگ</span></div>
            <span className="row-value num">{toman(perGb)}</span>
          </div>
          <div className="row">
            <div className="row-body"><span className="row-title">مبلغ تمدید</span></div>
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

      <div className="action-bar">
        <div className="action-bar-inner">
          <Button
            variant="filled"
            size="lg"
            className="btn-full"
            disabled={busy}
            onClick={() => (short ? setPaying(true) : setConfirming(true))}
          >
            {short
              ? `ادامه و پرداخت · ${toman(total - me.wallet)}`
              : `تمدید سرویس · ${toman(total)}`}
          </Button>
        </div>
      </div>

      <QuickTopUpSheet
        open={paying}
        onOpenChange={setPaying}
        orderTitle={`تمدید ${service.name} (+${fa(size)} گیگ · ${fa(days)} روز)`}
        totalToman={total}
        onPaidAndReady={onExtend}
      />

      <ConfirmSheet
        open={confirming}
        onOpenChange={setConfirming}
        title="تایید تمدید سرویس"
        description={`مبلغ ${toman(total)} از کیف پولت کسر می‌شه.`}
        confirmLabel="تایید و تمدید"
        busy={busy}
        onConfirm={onExtend}
      >
        <div className="modal-summary">
          <div className="modal-kv"><span>کانفیگ</span><strong className="ltr">{service.name}</strong></div>
          <div className="modal-kv"><span>حجم اضافه‌شده</span><strong className="num">+{fa(size)} گیگ</strong></div>
          <div className="modal-kv"><span>مدت از امروز</span><strong className="num">{fa(days)} روز</strong></div>
        </div>
      </ConfirmSheet>
    </div>
  )
}
