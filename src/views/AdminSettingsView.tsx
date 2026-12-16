import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Input, Sheet } from 'glisse'
import { api, type AdminSetting } from '@/api'
import { useApp } from '@/stores/app'
import { useUi } from '@/stores/ui'
import { ConfirmSheet } from '@/components/ConfirmSheet'
import { FIcon } from '@/components/FIcon'
import { PageTitle } from '@/components/PageTitle'
import { Tag } from '@/components/Tag'

const isAsciiOnly = (s: string) => /^[\x20-\x7e]+$/.test(s)

export default function AdminSettingsView() {
  const me = useApp((s) => s.me)
  const refreshMe = useApp((s) => s.refreshMe)
  const navigate = useNavigate()
  const toast = useUi((s) => s.toast)

  const [items, setItems] = useState<AdminSetting[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [editing, setEditing] = useState<AdminSetting | null>(null)
  const [val, setVal] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirmClear, setConfirmClear] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setItems(await api.getAdminSettings())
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

  const grouped = useMemo(() => {
    const map = new Map<string, AdminSetting[]>()
    for (const s of items) {
      const list = map.get(s.group) ?? []
      list.push(s)
      map.set(s.group, list)
    }
    return Array.from(map.entries())
  }, [items])

  if (!me?.isAdmin) return null

  function openEdit(s: AdminSetting) {
    setEditing(s)
    // Pre-fill non-secret values so admin doesn't have to retype from scratch
    setVal(!s.secret && s.isSet ? s.preview : '')
  }

  async function onSave() {
    if (!editing || busy) return
    setBusy(true)
    try {
      await api.setAdminSetting(editing.key, val.trim())
      setEditing(null)
      toast('تنظیم ذخیره شد', 'success')
      await Promise.all([load(), refreshMe().catch(() => {})])
    } catch (e) {
      toast((e as Error).message, 'error')
    } finally {
      setBusy(false)
    }
  }

  async function onClear() {
    if (!editing || busy) return
    setBusy(true)
    try {
      await api.setAdminSetting(editing.key, '')
      setConfirmClear(false)
      setEditing(null)
      toast('مقدار پاک شد', 'info')
      await Promise.all([load(), refreshMe().catch(() => {})])
    } catch (e) {
      toast((e as Error).message, 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="screen">
      <PageTitle title="تنظیمات ربات و درگاه‌ها" subtitle="برای تغییر روی هر گزینه بزن" back="/admin" />

      {loading && items.length === 0 ? (
        <div className="skeleton" style={{ height: 220 }} />
      ) : error && items.length === 0 ? (
        <div className="card empty-state">
          <FIcon name="error" size={40} style={{ color: 'var(--danger)' }} />
          <div className="empty-title">خطا در دریافت تنظیمات</div>
          <div className="empty-desc">{error}</div>
          <div className="empty-actions">
            <Button variant="filled" size="md" onClick={load}>تلاش دوباره</Button>
          </div>
        </div>
      ) : (
        grouped.map(([group, list]) => (
          <section key={group} className="section">
            <div className="section-head"><span>{group}</span></div>
            <div className="card">
              {list.map((s) => (
                <button key={s.key} type="button" className="row row-btn" onClick={() => openEdit(s)}>
                  <div className="row-body">
                    <span className="row-title">{s.title}</span>
                    <span
                      className={`row-subtitle ${s.isSet && isAsciiOnly(s.preview) ? 'ltr mono' : ''}`}
                      style={{ fontSize: 12.5 }}
                    >
                      {s.isSet ? s.preview : 'هنوز تنظیم نشده'}
                    </span>
                  </div>
                  <span className="row-after">
                    <Tag tone={s.isSet ? 'success' : 'neutral'}>{s.isSet ? 'تنظیم‌شده' : 'خالی'}</Tag>
                    <FIcon name="chevronEnd" size={16} />
                  </span>
                </button>
              ))}
            </div>
          </section>
        ))
      )}

      <Sheet
        open={!!editing}
        onOpenChange={(o) => {
          if (!o) setEditing(null)
        }}
        handle
        closeButton
        title={editing?.title}
      >
        {editing && (
          <div className="sheet-content">
            {editing.hint && <p className="sheet-desc">{editing.hint}</p>}
            <Input
              size="lg"
              type={editing.secret ? 'password' : 'text'}
              className={editing.secret ? 'ltr mono' : undefined}
              placeholder={editing.secret && editing.isSet ? 'مقدار جدید را وارد کن...' : 'مقدار...'}
              value={val}
              onValueChange={setVal}
              clearable
            />
            <div className="sheet-actions">
              <Button
                variant="filled"
                size="lg"
                className="btn-full"
                loading={busy}
                disabled={!val.trim()}
                onClick={onSave}
              >
                ذخیره
              </Button>
              {editing.isSet && (
                <Button
                  variant="glass"
                  destructive
                  size="lg"
                  className="btn-full"
                  onClick={() => setConfirmClear(true)}
                  disabled={busy}
                >
                  پاک کردن مقدار فعلی
                </Button>
              )}
            </div>
          </div>
        )}
      </Sheet>

      <ConfirmSheet
        open={confirmClear}
        onOpenChange={setConfirmClear}
        title="پاک کردن تنظیم"
        description={editing ? `مقدار «${editing.title}» پاک می‌شه. مطمئنی؟` : undefined}
        confirmLabel="پاک کن"
        destructive
        busy={busy}
        onConfirm={onClear}
      />
    </div>
  )
}
