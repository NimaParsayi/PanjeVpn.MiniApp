import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, SearchField } from 'glisse'
import { api, type AdminInfo, type AdminUser } from '@/api'
import { useApp } from '@/stores/app'
import { useUi } from '@/stores/ui'
import { asciiDigits } from '@/utils/format'
import { ConfirmSheet } from '@/components/ConfirmSheet'
import { FIcon } from '@/components/FIcon'
import { PageTitle } from '@/components/PageTitle'
import { Tag } from '@/components/Tag'

const INVISIBLE_RE = /[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g

export default function AdminAdminsView() {
  const me = useApp((s) => s.me)
  const navigate = useNavigate()
  const toast = useUi((s) => s.toast)

  const [admins, setAdmins] = useState<AdminInfo[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<AdminUser[]>([])
  const [busyId, setBusyId] = useState<number | null>(null)
  const [confirmRemove, setConfirmRemove] = useState<AdminInfo | null>(null)
  const seqRef = useRef(0)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setAdmins(await api.getAdmins())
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

  const adminIds = new Set(admins.map((a) => a.telegramId))

  async function onAdd(u: AdminUser) {
    if (busyId !== null || adminIds.has(u.telegramId)) return
    setBusyId(u.telegramId)
    try {
      setAdmins(await api.addAdmin(u.telegramId))
      setQuery('')
      setResults([])
      toast('ادمین جدید اضافه شد', 'success')
    } catch (e) {
      toast((e as Error).message, 'error')
    } finally {
      setBusyId(null)
    }
  }

  async function onRemove() {
    if (!confirmRemove || busyId !== null) return
    setBusyId(confirmRemove.telegramId)
    try {
      setAdmins(await api.removeAdmin(confirmRemove.telegramId))
      setConfirmRemove(null)
      toast('دسترسی ادمین حذف شد', 'info')
    } catch (e) {
      toast((e as Error).message, 'error')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="screen">
      <PageTitle title="مدیریت ادمین‌ها" subtitle="افزودن یا حذف دسترسی پنل مدیریت" back="/admin" />

      <SearchField
        size="lg"
        placeholder="جستجوی کاربر برای افزودن به ادمین‌ها..."
        value={query}
        onValueChange={setQuery}
      />

      {results.length > 0 && (
        <section className="section">
          <div className="section-head"><span>نتایج جستجو</span></div>
          <div className="card">
            {results.map((u) => {
              const already = adminIds.has(u.telegramId)
              return (
                <button
                  key={u.telegramId}
                  type="button"
                  className="row row-btn"
                  disabled={already || busyId !== null}
                  onClick={() => onAdd(u)}
                >
                  <div className="row-body">
                    <span className="row-title ltr">{u.username ? `@${u.username}` : u.telegramId}</span>
                    <span className="row-subtitle ltr">{u.telegramId}</span>
                  </div>
                  <span className="row-after">
                    {already ? (
                      <Tag tone="success">ادمینه</Tag>
                    ) : (
                      <Tag tone="info">{busyId === u.telegramId ? '...' : 'افزودن'}</Tag>
                    )}
                  </span>
                </button>
              )
            })}
          </div>
          <div className="section-foot">روی هر کاربر بزن تا به لیست ادمین‌ها اضافه بشه.</div>
        </section>
      )}

      <section className="section">
        <div className="section-head"><span>ادمین‌های فعلی</span></div>
        {loading && admins.length === 0 ? (
          <div className="skeleton" style={{ height: 140 }} />
        ) : error && admins.length === 0 ? (
          <div className="card empty-state">
            <FIcon name="error" size={40} style={{ color: 'var(--danger)' }} />
            <div className="empty-title">خطا در دریافت لیست ادمین‌ها</div>
            <div className="empty-desc">{error}</div>
            <div className="empty-actions">
              <Button variant="filled" size="md" onClick={load}>تلاش دوباره</Button>
            </div>
          </div>
        ) : (
          <div className="card">
            {admins.map((a) => (
              <div key={a.telegramId} className="row">
                <div className="row-body">
                  <span className="row-title ltr">{a.username ? `@${a.username}` : a.telegramId}</span>
                  <span className="row-subtitle ltr">{a.telegramId}</span>
                </div>
                <span className="row-after">
                  {a.isOwner ? (
                    <Tag tone="info">اصلی</Tag>
                  ) : a.isMe ? (
                    <Tag tone="success">شما</Tag>
                  ) : (
                    <Button
                      variant="glass"
                      destructive
                      size="sm"
                      loading={busyId === a.telegramId}
                      onClick={() => setConfirmRemove(a)}
                    >
                      حذف
                    </Button>
                  )}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      <ConfirmSheet
        open={!!confirmRemove}
        onOpenChange={(o) => {
          if (!o) setConfirmRemove(null)
        }}
        title="حذف ادمین"
        description={
          confirmRemove
            ? `دسترسی مدیریت از ${confirmRemove.username ? `@${confirmRemove.username}` : confirmRemove.telegramId} گرفته می‌شه.`
            : undefined
        }
        confirmLabel="حذف دسترسی"
        destructive
        busy={busyId !== null}
        onConfirm={onRemove}
      />
    </div>
  )
}
