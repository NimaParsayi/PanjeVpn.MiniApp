import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Input, Sheet } from 'glisse'
import { api, type ForceJoinChannel } from '@/api'
import { useApp } from '@/stores/app'
import { useUi } from '@/stores/ui'
import { haptic, openLink } from '@/telegram/webapp'
import { fa } from '@/utils/format'
import { ConfirmSheet } from '@/components/ConfirmSheet'
import { FIcon } from '@/components/FIcon'
import { PageTitle } from '@/components/PageTitle'
import { ToneIcon } from '@/components/ToneIcon'

export default function AdminForceJoinView() {
  const me = useApp((s) => s.me)
  const navigate = useNavigate()
  const toast = useUi((s) => s.toast)

  const [items, setItems] = useState<ForceJoinChannel[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [addOpen, setAddOpen] = useState(false)
  const [channel, setChannel] = useState('')
  const [title, setTitle] = useState('')
  const [url, setUrl] = useState('')
  const [busy, setBusy] = useState(false)

  const [toRemove, setToRemove] = useState<ForceJoinChannel | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setItems(await api.getAdminForceJoin())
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

  const isPrivateId = channel.trim().startsWith('-')

  async function onAdd() {
    if (!channel.trim() || busy) return
    setBusy(true)
    try {
      const next = await api.addAdminForceJoin({
        channel: channel.trim(),
        title: title.trim() || null,
        url: url.trim() || null,
      })
      setItems(next)
      setAddOpen(false)
      setChannel('')
      setTitle('')
      setUrl('')
      haptic.success()
      toast('کانال عضویت اجباری اضافه شد', 'success')
    } catch (e) {
      haptic.error()
      toast((e as Error).message, 'error')
    } finally {
      setBusy(false)
    }
  }

  async function onRemove() {
    if (!toRemove || busy) return
    setBusy(true)
    try {
      const next = await api.removeAdminForceJoin(toRemove.channel)
      setItems(next)
      setToRemove(null)
      haptic.success()
      toast('کانال حذف شد', 'info')
    } catch (e) {
      haptic.error()
      toast((e as Error).message, 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="screen">
      <PageTitle
        title="عضویت اجباری کانال‌ها"
        subtitle={items.length > 0 ? `${fa(items.length)} کانال فعال` : 'فعلاً خاموش است (کانالی ثبت نشده)'}
        back="/admin"
        trailing={
          <Button
            variant="filled"
            size="md"
            icon={<FIcon name="plus" size={18} />}
            onClick={() => setAddOpen(true)}
          >
            افزودن
          </Button>
        }
      />

      <div className="banner banner--info">
        <span className="banner-icon" style={{ color: 'var(--p-accent)' }}>
          <FIcon name="info" size={20} />
        </span>
        <div className="banner-body">
          <div className="banner-title">نکته مهم</div>
          <div className="banner-desc">
            ربات باید در همه‌ی کانال‌های زیر <strong>ادمین</strong> باشد تا بتواند عضویت کاربران را بررسی کند. ادمین‌های ربات از عضویت اجباری معاف‌اند.
          </div>
        </div>
      </div>

      {loading && items.length === 0 ? (
        <div className="skeleton" style={{ height: 140 }} />
      ) : error && items.length === 0 ? (
        <div className="card empty-state">
          <FIcon name="error" size={40} style={{ color: 'var(--danger)' }} />
          <div className="empty-title">خطا در دریافت لیست</div>
          <div className="empty-desc">{error}</div>
          <div className="empty-actions">
            <Button variant="filled" size="md" onClick={load}>تلاش دوباره</Button>
          </div>
        </div>
      ) : items.length === 0 ? (
        <div className="card empty-state">
          <FIcon name="megaphone" size={42} style={{ color: 'var(--p-hint)' }} />
          <div className="empty-title">کانالی ثبت نشده</div>
          <div className="empty-desc">
            برای فعال کردن عضویت اجباری، یک یا چند کانال عمومی یا خصوصی اضافه کن.
          </div>
          <div className="empty-actions">
            <Button variant="filled" size="md" icon={<FIcon name="plus" size={16} />} onClick={() => setAddOpen(true)}>
              افزودن اولین کانال
            </Button>
          </div>
        </div>
      ) : (
        <div className="card">
          {items.map((c) => (
            <div key={c.channel} className="row">
              <ToneIcon icon="megaphone" tone="primary" size={40} />
              <div className="row-body">
                <span className="row-title" style={{ fontWeight: 600 }}>{c.displayTitle}</span>
                <span className="row-subtitle ltr mono" style={{ fontSize: 12.5 }}>{c.channel}</span>
                {c.url && c.url !== `https://t.me/${c.channel.replace(/^@/, '')}` && (
                  <span className="row-desc ltr" style={{ fontSize: 11.5 }}>{c.url}</span>
                )}
              </div>
              <div style={{ display: 'flex', gap: 6, flex: 'none' }}>
                {c.url && (
                  <Button
                    variant="glass"
                    size="sm"
                    icon={<FIcon name="link" size={15} />}
                    aria-label="باز کردن کانال"
                    onClick={() => openLink(c.url!)}
                  />
                )}
                <Button
                  variant="glass"
                  destructive
                  size="sm"
                  icon={<FIcon name="trash" size={15} />}
                  aria-label="حذف کانال"
                  onClick={() => setToRemove(c)}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      <Sheet
        open={addOpen}
        onOpenChange={(o) => {
          if (!busy) setAddOpen(o)
        }}
        handle
        closeButton={!busy}
        dismissible={!busy}
        title="افزودن کانال عضویت اجباری"
      >
        <div className="sheet-content" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--p-hint)' }}>یوزرنیم یا آیدی عددی کانال</span>
            <Input
              size="lg"
              className="ltr mono"
              placeholder="@PanjeVPN یا -1001234567890"
              value={channel}
              onValueChange={setChannel}
              clearable
            />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--p-hint)' }}>عنوان نمایشی (اختیاری)</span>
            <Input
              size="lg"
              placeholder="مثلاً کانال اصلی پنجه"
              value={title}
              onValueChange={setTitle}
              clearable
            />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--p-hint)' }}>
              {isPrivateId ? 'لینک دعوت کانال خصوصی (الزامی)' : 'لینک عضویت (اختیاری)'}
            </span>
            <Input
              size="lg"
              className="ltr mono"
              placeholder="https://t.me/+InviteLink"
              value={url}
              onValueChange={setUrl}
              clearable
            />
          </div>
          <div className="sheet-actions">
            <Button
              variant="filled"
              size="lg"
              className="btn-full"
              loading={busy}
              disabled={!channel.trim() || (isPrivateId && !url.trim())}
              onClick={() => void onAdd()}
            >
              افزودن کانال
            </Button>
          </div>
        </div>
      </Sheet>

      <ConfirmSheet
        open={!!toRemove}
        onOpenChange={(o) => {
          if (!o) setToRemove(null)
        }}
        title="حذف کانال عضویت اجباری"
        description={toRemove ? `کانال «${toRemove.displayTitle}» از لیست عضویت اجباری حذف شود؟` : undefined}
        confirmLabel="حذف کن"
        destructive
        busy={busy}
        onConfirm={() => void onRemove()}
      />
    </div>
  )
}
