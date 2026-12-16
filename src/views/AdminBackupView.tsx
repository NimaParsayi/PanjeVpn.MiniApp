import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from 'glisse'
import { api, type Backups } from '@/api'
import { useApp } from '@/stores/app'
import { useUi } from '@/stores/ui'
import { date, fa, faDecimal, timeOfDay } from '@/utils/format'
import { FIcon } from '@/components/FIcon'
import { PageTitle } from '@/components/PageTitle'
import { Tag, type TagTone } from '@/components/Tag'

const KIND_META: Record<string, { label: string; tone: TagTone }> = {
  auto: { label: 'خودکار', tone: 'neutral' },
  manual: { label: 'دستی', tone: 'info' },
  'pre-restore': { label: 'پیش از بازیابی', tone: 'warning' },
}

const fmtBytes = (b: number) =>
  b >= 1024 * 1024 ? `${faDecimal(b / (1024 * 1024))} MB` : `${fa(Math.max(1, Math.round(b / 1024)))} KB`

export default function AdminBackupView() {
  const me = useApp((s) => s.me)
  const navigate = useNavigate()
  const toast = useUi((s) => s.toast)

  const [data, setData] = useState<Backups | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [sending, setSending] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setData(await api.getBackups())
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (me && !me.isAdmin) {
      navigate('/', { replace: true })
      return
    }
    void load()
  }, [me, navigate, load])

  if (!me?.isAdmin) return null

  async function onCreate() {
    if (creating) return
    setCreating(true)
    try {
      setData(await api.createBackup())
      toast('بک‌اپ جدید ساخته شد', 'success')
    } catch (e) {
      toast((e as Error).message, 'error')
    } finally {
      setCreating(false)
    }
  }

  async function onSend(name: string) {
    if (sending) return
    setSending(name)
    try {
      const r = await api.sendBackup(name)
      if (r.sent) toast('فایل بک‌اپ به پی‌وی تلگرامت ارسال شد', 'success')
      else toast(r.reason || 'ارسال انجام نشد', 'error')
    } catch (e) {
      toast((e as Error).message, 'error')
    } finally {
      setSending(null)
    }
  }

  return (
    <div className="screen with-action-bar">
      <PageTitle title="بک‌اپ دیتابیس" subtitle="برای دریافت فایل در تلگرام روی هر بک‌اپ بزن" back="/admin" />

      {loading && !data ? (
        <div className="skeleton" style={{ height: 180 }} />
      ) : error && !data ? (
        <div className="card empty-state">
          <FIcon name="error" size={40} style={{ color: 'var(--danger)' }} />
          <div className="empty-title">خطا در دریافت بک‌اپ‌ها</div>
          <div className="empty-desc">{error}</div>
          <div className="empty-actions">
            <Button variant="filled" size="md" onClick={load}>تلاش دوباره</Button>
          </div>
        </div>
      ) : data ? (
        <>
          <div className="banner banner--info">
            <span className="banner-icon" style={{ color: 'var(--p-button)' }}>
              <FIcon name="clock" size={20} />
            </span>
            <div className="banner-body">
              <div className="banner-title">بک‌اپ خودکار فعال است</div>
              <div className="banner-desc num">
                هر {fa(data.intervalHours)} ساعت · نگهداری {fa(data.keep)} فایل آخر · ارسال خودکار به تلگرام:{' '}
                {data.sendToTelegram ? 'روشن' : 'خاموش'}
              </div>
            </div>
          </div>

          {data.items.length > 0 ? (
            <div className="card">
              {data.items.map((f) => {
                const km = KIND_META[f.kind] ?? KIND_META.auto
                const isSending = sending === f.name
                return (
                  <button
                    key={f.name}
                    type="button"
                    className="row row-btn"
                    disabled={sending !== null}
                    onClick={() => onSend(f.name)}
                  >
                    <div className="row-body">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <span className="row-title num">{date(f.createdAt)} · {timeOfDay(f.createdAt)}</span>
                        <Tag tone={km.tone}>{km.label}</Tag>
                      </div>
                      <span className="row-subtitle ltr num">{fmtBytes(f.size)}</span>
                    </div>
                    <span className="row-after">
                      {isSending ? <Tag tone="info">در حال ارسال...</Tag> : <FIcon name="send" size={18} />}
                    </span>
                  </button>
                )
              })}
            </div>
          ) : (
            <div className="card empty-state">
              <div className="empty-title">هنوز بک‌اپی ساخته نشده</div>
            </div>
          )}
        </>
      ) : null}

      <div className="action-bar">
        <div className="action-bar-inner">
          <Button
            variant="filled"
            size="lg"
            className="btn-full"
            loading={creating}
            icon={<FIcon name="download" size={18} />}
            onClick={onCreate}
          >
            بک‌اپ همین الان
          </Button>
        </div>
      </div>
    </div>
  )
}
