import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Button } from 'glisse'
import { api, type UserService } from '@/api'
import { useUi } from '@/stores/ui'
import { copyText, haptic } from '@/telegram/webapp'
import { ago, date, fa, faDecimal, gb, remaining } from '@/utils/format'
import { CopyCell } from '@/components/CopyCell'
import { FIcon } from '@/components/FIcon'
import { FQr } from '@/components/FQr'
import { PageTitle } from '@/components/PageTitle'
import { getServiceStatus } from '@/components/ServiceCell'
import { Tag } from '@/components/Tag'
import { ToneIcon } from '@/components/ToneIcon'
import { UsageBar } from '@/components/UsageBar'

export default function ServiceView() {
  const { id } = useParams<{ id: string }>()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const toast = useUi((s) => s.toast)

  const isCreated = params.get('created') === '1'
  const isTrial = params.get('trial') === '1'

  const [service, setService] = useState<UserService | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [showQr, setShowQr] = useState(isCreated)

  const load = useCallback(async () => {
    if (!id) return
    setLoading(true)
    setError(null)
    try {
      const data = await api.getService(id)
      setService(data)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    void load()
  }, [load])

  async function copySub() {
    if (!service) return
    const ok = await copyText(service.subscriptionUrl)
    if (ok) {
      haptic.tap()
      toast('لینک اتصال کپی شد', 'success', 1600)
    } else {
      toast('کپی انجام نشد', 'error')
    }
  }

  if (loading && !service) {
    return (
      <div className="screen">
        <PageTitle title="جزئیات سرویس" back="/services" />
        <div className="skeleton" style={{ height: 112 }} />
        <div className="skeleton" style={{ height: 180 }} />
      </div>
    )
  }

  if (error || !service) {
    return (
      <div className="screen">
        <PageTitle title="جزئیات سرویس" back="/services" />
        <div className="card empty-state">
          <FIcon name="error" size={44} style={{ color: 'var(--danger)' }} />
          <div className="empty-title">سرویس بارگذاری نشد</div>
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

  const st = getServiceStatus(service)
  const remainGb = Math.max(0, service.totalGb - service.usedGb)
  const pct = Math.round(st.ratio * 100)

  return (
    <div className="screen">
      <PageTitle
        title="جزئیات سرویس"
        back="/services"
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

      {isCreated && (
        <div className="banner banner--success">
          <span className="banner-icon" style={{ color: 'var(--success)' }}>
            <FIcon name="checkCircle" size={20} />
          </span>
          <div className="banner-body">
            <div className="banner-title">
              {isTrial ? 'سرویس تست رایگان آماده شد!' : 'سرویس جدیدت با موفقیت ساخته شد!'}
            </div>
            <div className="banner-desc">
              لینک زیر رو کپی کن یا QR رو اسکن کن و توی برنامه VPN وارد کن. لطفاً لینک کانفیگ رو توی پیام‌رسان‌های ایرانی یا پیامک ارسال نکن.
            </div>
          </div>
        </div>
      )}

      {/* Service Header Card */}
      <div className="card card-pad" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <ToneIcon icon={service.icon} tone={service.tone} size={48} emoji={service.emojiId} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span className="ltr" style={{ fontSize: 17, fontWeight: 700 }}>{service.name}</span>
              <Tag tone={st.tone} dot>{st.label}</Tag>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
              <span style={{ fontSize: 13, color: 'var(--p-hint)' }}>{service.planName}</span>
              {service.priceAtTime === 0 && <Tag tone="info">تست</Tag>}
            </div>
          </div>
        </div>

        {!st.unlimited && !service.unavailable && (
          <Button
            variant="filled"
            size="lg"
            className="btn-full"
            icon={<FIcon name="refresh" size={18} />}
            onClick={() => navigate(`/services/${service.id}/extend`)}
          >
            تمدید سرویس
          </Button>
        )}
      </div>

      {/* Usage Section */}
      {service.unavailable ? (
        <div className="banner banner--warning">
          <span className="banner-icon" style={{ color: 'var(--warning)' }}>
            <FIcon name="warning" size={20} />
          </span>
          <div className="banner-body">
            <div className="banner-title">سرور موقتاً در دسترس نیست</div>
            <div className="banner-desc">اطلاعات مصرف و تاریخ انقضا فعلاً خوانده نشد. کمی بعد دوباره امتحان کن.</div>
          </div>
        </div>
      ) : (
        <section className="section">
          <div className="section-head">
            <span>مصرف و وضعیت</span>
            {!st.unlimited && <Tag tone={pct >= 90 ? 'danger' : pct >= 75 ? 'warning' : 'info'}>{fa(pct)}٪</Tag>}
          </div>
          <div className="card">
            <div className="card-pad" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                <span className="num" style={{ fontSize: 15, fontWeight: 600 }}>
                  {st.unlimited
                    ? `${faDecimal(service.usedGb)} گیگ مصرف شده`
                    : `${faDecimal(service.usedGb)} از ${faDecimal(service.totalGb)} گیگ`}
                </span>
                <span className="num" style={{ fontSize: 12.5, color: 'var(--p-hint)' }}>
                  {st.unlimited ? 'نامحدود' : `${gb(remainGb)} باقی‌مانده`}
                </span>
              </div>
              {!st.unlimited && <UsageBar ratio={st.ratio} />}
            </div>

            <div className="row">
              <div className="row-body"><span className="row-title">زمان باقی‌مانده</span></div>
              <span className="row-value num">{remaining(service.expireAt)}</span>
            </div>
            <div className="row">
              <div className="row-body"><span className="row-title">تاریخ انقضا</span></div>
              <span className="row-value num">{date(service.expireAt)}</span>
            </div>
            <div className="row">
              <div className="row-body"><span className="row-title">آخرین اتصال</span></div>
              <span className="row-value num">{ago(service.lastOnlineAt)}</span>
            </div>
          </div>
        </section>
      )}

      {/* Connection Link & QR */}
      <section className="section">
        <div className="section-head">
          <span>لینک اتصال</span>
        </div>
        <div className="card">
          {showQr && (
            <div className="card-pad" style={{ borderBottom: '1px solid var(--border-subtle)' }}>
              <FQr value={service.subscriptionUrl} />
            </div>
          )}
          <CopyCell
            label="لینک اشتراک (Subscription)"
            value={service.subscriptionUrl}
            ltr
            mono
            toastText="لینک اتصال کپی شد"
          />
          <div className="card-pad" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <Button variant="filled" size="lg" icon={<FIcon name="copy" size={16} />} onClick={copySub}>
              کپی لینک
            </Button>
            <Button
              variant="glass"
              size="lg"
              icon={<FIcon name="qr" size={16} />}
              onClick={() => setShowQr((v) => !v)}
            >
              {showQr ? 'بستن QR' : 'نمایش QR'}
            </Button>
          </div>
        </div>
      </section>
    </div>
  )
}
