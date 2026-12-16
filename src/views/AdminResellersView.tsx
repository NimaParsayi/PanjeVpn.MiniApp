import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Input, SearchField, Sheet } from 'glisse'
import { api, type AdminUser, type ResellerInfo } from '@/api'
import { useApp } from '@/stores/app'
import { useUi } from '@/stores/ui'
import { asciiDigits, fa, toman } from '@/utils/format'
import { ConfirmSheet } from '@/components/ConfirmSheet'
import { FIcon } from '@/components/FIcon'
import { PageTitle } from '@/components/PageTitle'
import { Tag } from '@/components/Tag'

const INVISIBLE_RE = /[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g
const TITLE_RE = /^[A-Za-z0-9_]{2,20}$/

export default function AdminResellersView() {
  const me = useApp((s) => s.me)
  const navigate = useNavigate()
  const toast = useUi((s) => s.toast)

  const [resellers, setResellers] = useState<ResellerInfo[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<AdminUser[]>([])

  const [editing, setEditing] = useState<{ telegramId: number; label: string; title: string } | null>(null)
  const [saving, setSaving] = useState(false)
  const [confirmRemove, setConfirmRemove] = useState<ResellerInfo | null>(null)
  const [removing, setRemoving] = useState(false)
  const seqRef = useRef(0)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setResellers(await api.getResellers())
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

  useEffect(() => {
    const clean = asciiDigits(query).replace(INVISIBLE_RE, '').trim()
    if (!clean) {
      setResults([])
      return
    }
    const req = ++seqRef.current
    const id = window.setTimeout(async () => {
      try {
        const list = await api.searchUsers(clean)
        if (req === seqRef.current) setResults(list)
      } catch {
        if (req === seqRef.current) setResults([])
      }
    }, 250)
    return () => window.clearTimeout(id)
  }, [query])

  if (!me?.isAdmin) return null

  const titleValid = !!editing && TITLE_RE.test(editing.title.trim())

  async function onSave() {
    if (!editing || !titleValid || saving) return
    setSaving(true)
    try {
      setResellers(await api.saveReseller(editing.telegramId, editing.title.trim()))
      setEditing(null)
      setQuery('')
      setResults([])
      toast('نماینده ذخیره شد', 'success')
    } catch (e) {
      toast((e as Error).message, 'error')
    } finally {
      setSaving(false)
    }
  }

  async function onRemove() {
    if (!confirmRemove || removing) return
    setRemoving(true)
    try {
      setResellers(await api.removeReseller(confirmRemove.telegramId))
      setConfirmRemove(null)
      toast('نماینده حذف شد', 'info')
    } catch (e) {
      toast((e as Error).message, 'error')
    } finally {
      setRemoving(false)
    }
  }

  return (
    <div className="screen">
      <PageTitle title="مدیریت نمایندگان" subtitle="تعیین پیشوند اختصاصی کانفیگ و پلن‌های نمایندگی" back="/admin" />

      <SearchField
        size="lg"
        placeholder="جستجوی کاربر برای افزودن نماینده..."
        value={query}
        onValueChange={setQuery}
      />

      {results.length > 0 && (
        <div className="card">
          {results.map((u) => {
            const existing = resellers.find((r) => r.telegramId === u.telegramId)
            return (
              <button
                key={u.telegramId}
                type="button"
                className="row row-btn"
                onClick={() =>
                  setEditing({
                    telegramId: u.telegramId,
                    label: u.username ? `@${u.username}` : String(u.telegramId),
                    title: existing?.title ?? '',
                  })
                }
              >
                <div className="row-body">
                  <span className="row-title ltr">{u.username ? `@${u.username}` : u.telegramId}</span>
                  <span className="row-subtitle ltr">{u.telegramId}</span>
                </div>
                <span className="row-after">
                  <Tag tone={existing ? 'success' : 'info'}>{existing ? existing.title : 'افزودن'}</Tag>
                </span>
              </button>
            )
          })}
        </div>
      )}

      <section className="section">
        <div className="section-head"><span>نمایندگان فعلی</span></div>
        {loading && resellers.length === 0 ? (
          <div className="skeleton" style={{ height: 140 }} />
        ) : error && resellers.length === 0 ? (
          <div className="card empty-state">
            <FIcon name="error" size={40} style={{ color: 'var(--danger)' }} />
            <div className="empty-title">خطا در دریافت لیست نمایندگان</div>
            <div className="empty-desc">{error}</div>
            <div className="empty-actions">
              <Button variant="filled" size="md" onClick={load}>تلاش دوباره</Button>
            </div>
          </div>
        ) : resellers.length > 0 ? (
          <div className="card">
            {resellers.map((r) => (
              <div key={r.telegramId} className="row">
                <div className="row-body">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <span className="row-title ltr" style={{ fontWeight: 600 }}>
                      {r.username ? `@${r.username}` : r.telegramId}
                    </span>
                    <Tag tone="info"><span className="ltr">{r.title}</span></Tag>
                  </div>
                  <span className="row-subtitle num">
                    {fa(r.services)} سرویس · {toman(r.wallet)}
                  </span>
                </div>
                <span className="row-after">
                  <Button
                    variant="glass"
                    size="sm"
                    icon={<FIcon name="edit" size={15} />}
                    aria-label="ویرایش پیشوند"
                    onClick={() =>
                      setEditing({
                        telegramId: r.telegramId,
                        label: r.username ? `@${r.username}` : String(r.telegramId),
                        title: r.title,
                      })
                    }
                  />
                  <Button
                    variant="glass"
                    destructive
                    size="sm"
                    icon={<FIcon name="trash" size={15} />}
                    aria-label="حذف نماینده"
                    onClick={() => setConfirmRemove(r)}
                  />
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="card empty-state">
            <div className="empty-title">هنوز نماینده‌ای ثبت نشده</div>
          </div>
        )}
      </section>

      <Sheet
        open={!!editing}
        onOpenChange={(o) => {
          if (!o) setEditing(null)
        }}
        handle
        closeButton
        title={editing ? `پیشوند نماینده (${editing.label})` : 'پیشوند نماینده'}
      >
        {editing && (
          <div className="sheet-content">
            <Input
              size="lg"
              className="ltr mono"
              placeholder="مثلاً ali_vpn"
              value={editing.title}
              maxLength={20}
              onValueChange={(v) =>
                setEditing((prev) => (prev ? { ...prev, title: v.replace(/[^A-Za-z0-9_]/g, '') } : null))
              }
              clearable
            />
            {!titleValid ? (
              <span className="field-error">۲ تا ۲۰ کاراکتر انگلیسی، عدد یا _ وارد کن.</span>
            ) : (
              <span className="field-hint">
                نمونه نام کانفیگ: <span className="ltr mono">{editing.title}-config</span>
              </span>
            )}
            <Button
              variant="filled"
              size="lg"
              className="btn-full"
              disabled={!titleValid || saving}
              loading={saving}
              onClick={onSave}
            >
              ذخیره
            </Button>
          </div>
        )}
      </Sheet>

      <ConfirmSheet
        open={!!confirmRemove}
        onOpenChange={(o) => {
          if (!o) setConfirmRemove(null)
        }}
        title="حذف نماینده"
        description={
          confirmRemove
            ? `دسترسی نمایندگی ${confirmRemove.username ? `@${confirmRemove.username}` : confirmRemove.telegramId} حذف می‌شه.`
            : undefined
        }
        confirmLabel="حذف کن"
        destructive
        busy={removing}
        onConfirm={onRemove}
      />
    </div>
  )
}
