import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Button } from 'glisse'
import { api, type AdminServiceDetail } from '@/api'
import { useApp } from '@/stores/app'
import { useUi } from '@/stores/ui'
import { copyText, haptic } from '@/telegram/webapp'
import { ago, date, fa, faDecimal, gb, remaining, toman } from '@/utils/format'
import { ConfirmSheet } from '@/components/ConfirmSheet'
import { CopyCell } from '@/components/CopyCell'
import { FIcon } from '@/components/FIcon'
import { FQr } from '@/components/FQr'
import { PageTitle } from '@/components/PageTitle'
import { Tag, type TagTone } from '@/components/Tag'
import { ToneIcon } from '@/components/ToneIcon'
import { UsageBar } from '@/components/UsageBar'

function adminServiceStatus(s: AdminServiceDetail): { label: string; tone: TagTone; ratio: number; unlimited: boolean } {
  const unlimited = s.totalGb === 0
  const ratio = !unlimited && s.totalGb > 0 ? Math.min(1, s.usedGb / s.totalGb) : 0
  if (s.unavailable) return { label: 'نامشخص', tone: 'neutral', ratio, unlimited }
  if (s.status === 'disabled') return { label: 'غیرفعال', tone: 'danger', ratio, unlimited }
  const expired = s.status === 'expired' || (s.expireAt != null && new Date(s.expireAt).getTime() <= Date.now())
  if (expired) return { label: 'منقضی', tone: 'danger', ratio, unlimited }
  if (s.status === 'limited' || (!unlimited && s.usedGb >= s.totalGb)) {
    return { label: 'اتمام حجم', tone: 'danger', ratio, unlimited }
  }
  if (s.status === 'on_hold') return { label: 'در انتظار اتصال', tone: 'warning', ratio, unlimited }
  return { label: 'فعال', tone: 'success', ratio, unlimited }
}

export default function AdminServiceDetailView() {
  const me = useApp((s) => s.me)
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const toast = useUi((s) => s.toast)

  const [service, setService] = useState<AdminServiceDetail | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [toggling, setToggling] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [showQr, setShowQr] = useState(false)

  const load = useCallback(async () => {
    if (!id) return
    setLoading(true)
    setError(null)
    try {
      const data = await api.getAdminService(id)
      setService(data)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    if (me && !me.isAdmin) {
      navigate('/', { replace: true })
      return
    }
    void load()
  }, [me, navigate, load])

  if (!me?.isAdmin) return null

  async function onCopy(text: string, label: string) {
    const ok = await copyText(text)
    if (ok) {
      haptic.tap()
      toast(label, 'success', 1500)
    } else {
      toast('کپی انجام نشد', 'error')
    }
  }

  async function onToggle() {
    if (!service || toggling) return
    const nextEnabled = service.status === 'disabled'
    setToggling(true)
    try {
      const updated = await api.toggleAdminService(service.id, nextEnabled)
      setService(updated)
      haptic.success()
      toast(nextEnabled ? 'سرویس با موفقیت فعال شد' : 'سرویس غیرفعال شد', 'success')
    } catch (e) {
      haptic.error()
      toast((e as Error).message, 'error')
    } finally {
      setToggling(false)
    }
  }

  async function onDelete() {
    if (!service || deleting) return
    setDeleting(true)
    try {
      await api.deleteAdminService(service.id)
      haptic.success()
      toast('سرویس از پنل و ربات حذف شد', 'success')
      navigate('/admin/services', { replace: true })
    } catch (e) {
      haptic.error()
      toast((e as Error).message, 'error')
      setDeleting(false)
    }
  }

  if (loading && !service) {
    return (
      <div className="screen">
        <PageTitle title="مدیریت سرویس" back="/admin/services" />
        <div className="skeleton" style={{ height: 120 }} />
        <div className="skeleton" style={{ height: 180 }} />
      </div>
    )
  }

  if (error || !service) {
    return (
      <div className="screen">
        <PageTitle title="مدیریت سرویس" back="/admin/services" />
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

  const st = adminServiceStatus(service)
  const isDisabled = service.status === 'disabled'
  const remainGb = Math.max(0, service.totalGb - service.usedGb)
  const pct = Math.round(st.ratio * 100)
  const panelLabel = service.panel === 'sanaei' ? 'سنایی' : 'پاسارگارد'

  return (
    <div className="screen">
      <PageTitle
        title="مدیریت سرویس"
        back="/admin/services"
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

      {/* Header & Quick Actions */}
      <div className="card card-pad" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <ToneIcon icon={service.icon} tone={service.tone} size={48} emoji={service.emojiId} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="ltr"
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  color: 'inherit',
                  fontSize: 17,
                  fontWeight: 700,
                  cursor: 'pointer',
                  textAlign: 'start',
                }}
                onClick={() => void onCopy(service.name, 'نام سرویس کپی شد')}
              >
                {service.name}
              </button>
              <Tag tone={st.tone} dot>{st.label}</Tag>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
              <span style={{ fontSize: 13, color: 'var(--p-hint)' }}>{service.planName}</span>
              <Tag tone="neutral">{panelLabel}</Tag>
              {service.priceAtTime === 0 && <Tag tone="info">تست</Tag>}
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: service.unavailable ? '1fr' : '1fr 1fr', gap: 10 }}>
          {!service.unavailable && (
            <Button
              variant={isDisabled ? 'filled' : 'glass'}
              destructive={!isDisabled}
              size="lg"
              loading={toggling}
              disabled={deleting}
              icon={<FIcon name={isDisabled ? 'checkCircle' : 'lock'} size={17} />}
              onClick={() => void onToggle()}
            >
              {isDisabled ? 'فعال کردن' : 'غیرفعال کردن'}
            </Button>
          )}
          <Button
            variant="filled"
            destructive
            size="lg"
            disabled={toggling || deleting}
            icon={<FIcon name="trash" size={17} />}
            onClick={() => setConfirmDelete(true)}
          >
            حذف سرویس
          </Button>
        </div>
      </div>

      {/* Usage & Status */}
      {service.unavailable ? (
        <div className="banner banner--warning">
          <span className="banner-icon" style={{ color: 'var(--warning)' }}>
            <FIcon name="warning" size={20} />
          </span>
          <div className="banner-body">
            <div className="banner-title">عدم ارتباط با پنل</div>
            <div className="banner-desc">
              اطلاعات لحظه‌ای از پنل دریافت نشد (ممکن است روی پنل حذف شده باشد). همچنان می‌توانی سرویس را حذف کنی.
            </div>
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
              <span className="row-value num">{service.expireAt ? remaining(service.expireAt) : 'نامحدود'}</span>
            </div>
            <div className="row">
              <div className="row-body"><span className="row-title">تاریخ انقضا</span></div>
              <span className="row-value num">{service.expireAt ? date(service.expireAt) : 'نامحدود'}</span>
            </div>
            <div className="row">
              <div className="row-body"><span className="row-title">آخرین اتصال</span></div>
              <span className="row-value num">{ago(service.lastOnlineAt)}</span>
            </div>
          </div>
        </section>
      )}

      {/* Owner & Record Info */}
      <section className="section">
        <div className="section-head">
          <span>مشخصات مالک و سفارش</span>
        </div>
        <div className="card">
          <button
            type="button"
            className="row row-btn"
            onClick={() => void onCopy(String(service.ownerTelegramId), 'شناسه مالک کپی شد')}
          >
            <div className="row-body"><span className="row-title">شناسه تلگرام مالک</span></div>
            <span className="row-value ltr num">{service.ownerTelegramId}</span>
            <span className="row-after"><FIcon name="copy" size={15} /></span>
          </button>
          {service.ownerUsername && (
            <button
              type="button"
              className="row row-btn"
              onClick={() => void onCopy(`@${service.ownerUsername}`, 'یوزرنیم مالک کپی شد')}
            >
              <div className="row-body"><span className="row-title">یوزرنیم مالک</span></div>
              <span className="row-value ltr">@{service.ownerUsername}</span>
              <span className="row-after"><FIcon name="copy" size={15} /></span>
            </button>
          )}
          <div className="row">
            <div className="row-body"><span className="row-title">مبلغ پرداختی</span></div>
            <span className="row-value num">{service.priceAtTime === 0 ? 'تست رایگان' : toman(service.priceAtTime)}</span>
          </div>
          <div className="row">
            <div className="row-body"><span className="row-title">تاریخ ساخت</span></div>
            <span className="row-value num">{date(service.createdAt)}</span>
          </div>
        </div>
      </section>

      {/* Connection Link & QR */}
      {service.subscriptionUrl && (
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
              <Button
                variant="filled"
                size="lg"
                icon={<FIcon name="copy" size={16} />}
                onClick={() => void onCopy(service.subscriptionUrl, 'لینک اتصال کپی شد')}
              >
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
      )}

      <ConfirmSheet
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="حذف کامل سرویس"
        description={
          <>
            سرویس <strong className="ltr">{service.name}</strong> هم از پنل VPN ({panelLabel}) و هم از لیست سرویس‌های ربات برای همیشه حذف می‌شود و قابل بازگشت نیست. مطمئن هستید؟
          </>
        }
        confirmLabel="بله، حذف کن"
        cancelLabel="انصراف"
        destructive
        busy={deleting}
        onConfirm={() => void onDelete()}
      />
    </div>
  )
}
